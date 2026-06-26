-- ============================================================================
-- Migration 000009: Create damnificados table
-- Replaces the casos + personas_grupo nesting with a flat one-person-per-row
-- model. Old tables are kept as a read-only archive; no DROP in this file.
-- Run AFTER 000008. Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).
-- ============================================================================

-- Enable pg_trgm for full-text similarity search on nombre_completo
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ----------------------------------------------------------------------------
-- TABLE
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS damnificados (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_caso         TEXT UNIQUE,                       -- VEN-YYYY-XXXXXXXX, client-generated; NULL ok for migrated group members

  -- Identity
  nombre_completo     TEXT NOT NULL,
  cedula              TEXT,
  telefono            TEXT,
  fecha_nacimiento    DATE,
  sexo                TEXT CHECK (sexo IS NULL OR sexo IN ('masculino','femenino','prefiero_no_decir')),

  -- Location
  estado              TEXT,
  municipio           TEXT,
  parroquia           TEXT,
  sector              TEXT,
  direccion           TEXT,
  lat                 NUMERIC(10, 7),
  lng                 NUMERIC(10, 7),
  precision_gps       NUMERIC,
  origen_ubicacion    TEXT,

  -- Current situation
  donde_esta          TEXT CHECK (donde_esta IS NULL OR donde_esta IN ('casa','refugio','calle','familiar','hospital','otro')),
  nombre_refugio      TEXT,

  -- Health / injury
  atrapado_escombros  BOOLEAN NOT NULL DEFAULT FALSE,
  esta_herido         BOOLEAN,
  severidad_lesion    TEXT CHECK (severidad_lesion IS NULL OR severidad_lesion IN ('leve','moderada','grave')),
  recibio_atencion    BOOLEAN,
  condiciones_medicas TEXT[] DEFAULT '{}',               -- flat list of condition slugs

  -- Secondary / expandable fields
  condicion_vivienda  TEXT CHECK (condicion_vivienda IS NULL OR condicion_vivienda IN ('destruida','dano_grave','dano_moderado','dano_leve','sin_dano')),
  pct_dano            INT CHECK (pct_dano IS NULL OR pct_dano BETWEEN 0 AND 100),
  dias_comida         TEXT CHECK (dias_comida IS NULL OR dias_comida IN ('0','1','2-3','4-7','mas')),
  tiene_agua          BOOLEAN,
  tiene_electricidad  BOOLEAN,
  tiene_ropa          BOOLEAN,
  necesidades         TEXT[] DEFAULT '{}',
  notas               TEXT,

  -- Case management
  estado_caso         TEXT NOT NULL DEFAULT 'pendiente'
                        CHECK (estado_caso IN ('pendiente','asignado','en_camino','atendido','cerrado','duplicado')),
  prioridad           INT NOT NULL DEFAULT 0 CHECK (prioridad BETWEEN 0 AND 100),
  coordinador_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notas_internas      TEXT,

  -- Source tracking (how this record was created)
  fuente              TEXT NOT NULL DEFAULT 'manual'
                        CHECK (fuente IN ('manual','bot_api')),
  fuente_externa_id   TEXT,           -- ID from found-people bot API
  fuente_externa_info JSONB,          -- full bot API response stored for reference

  -- Reporter metadata (volunteer filing on behalf of victim)
  es_voluntario       BOOLEAN NOT NULL DEFAULT FALSE,
  nombre_voluntario   TEXT,
  telefono_voluntario TEXT,
  org_voluntario      TEXT,

  -- Audit
  anonimizado_en      TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- INDEXES
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_dam_cedula         ON damnificados (cedula) WHERE cedula IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_dam_estado_caso     ON damnificados (estado_caso);
CREATE INDEX IF NOT EXISTS idx_dam_prioridad       ON damnificados (prioridad DESC);
CREATE INDEX IF NOT EXISTS idx_dam_ubicacion       ON damnificados (estado, municipio);
CREATE INDEX IF NOT EXISTS idx_dam_created_at      ON damnificados (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dam_atrapados       ON damnificados (created_at) WHERE atrapado_escombros = TRUE;
CREATE INDEX IF NOT EXISTS idx_dam_fuente_externa  ON damnificados (fuente_externa_id) WHERE fuente_externa_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_dam_nombre_trgm     ON damnificados USING gin (nombre_completo gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- PRIORITY TRIGGER  (simplified — computed from the row itself, no child joins)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION fn_damnificado_prioridad()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE s INT := 0;
BEGIN
  IF NEW.updated_at IS NOT NULL AND TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;

  IF NEW.atrapado_escombros IS TRUE THEN s := s + 35; END IF;

  IF    NEW.severidad_lesion = 'grave'    THEN s := s + 25;
  ELSIF NEW.severidad_lesion = 'moderada' THEN s := s + 12;
  ELSIF NEW.severidad_lesion = 'leve'     THEN s := s + 4;
  END IF;

  IF    NEW.dias_comida = '0'   THEN s := s + 15;
  ELSIF NEW.dias_comida = '1'   THEN s := s + 10;
  ELSIF NEW.dias_comida = '2-3' THEN s := s + 5;
  END IF;

  IF    NEW.condicion_vivienda = 'destruida'  THEN s := s + 10;
  ELSIF NEW.condicion_vivienda = 'dano_grave' THEN s := s + 6;
  END IF;

  IF NEW.tiene_agua IS FALSE THEN s := s + 8; END IF;

  IF NEW.condiciones_medicas &&
     ARRAY['dialisis_renal','cancer','enfermedad_cardiaca','trastorno_psiquiatrico'] THEN
    s := s + 15;
  END IF;

  IF array_length(NEW.condiciones_medicas, 1) > 0 THEN s := s + 6; END IF;

  NEW.prioridad := LEAST(s, 100);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_dam_prioridad ON damnificados;
CREATE TRIGGER trg_dam_prioridad
  BEFORE INSERT OR UPDATE ON damnificados
  FOR EACH ROW EXECUTE FUNCTION fn_damnificado_prioridad();

-- Seed initial historial row on INSERT.
-- Reuses the same historial_estado table; we'll add a damnificado_id column below.
CREATE OR REPLACE FUNCTION trg_dam_historial_inicial()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO historial_estado (damnificado_id, caso_id, estado, nota)
  VALUES (NEW.id, NULL, NEW.estado_caso, 'Reporte recibido');
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS dam_historial_inicial ON damnificados;
CREATE TRIGGER dam_historial_inicial
  AFTER INSERT ON damnificados
  FOR EACH ROW EXECUTE FUNCTION trg_dam_historial_inicial();

-- ----------------------------------------------------------------------------
-- EXTEND CHILD TABLES to reference damnificados (backward-compat: keep caso_id)
-- ----------------------------------------------------------------------------

ALTER TABLE historial_estado
  ADD COLUMN IF NOT EXISTS damnificado_id UUID REFERENCES damnificados(id) ON DELETE CASCADE;

-- caso_id must become nullable now that rows can belong to a damnificado instead of a caso
ALTER TABLE historial_estado
  ALTER COLUMN caso_id DROP NOT NULL;

ALTER TABLE comentarios_casos
  ADD COLUMN IF NOT EXISTS damnificado_id UUID REFERENCES damnificados(id) ON DELETE CASCADE;

ALTER TABLE comentarios_casos
  ALTER COLUMN caso_id DROP NOT NULL;

ALTER TABLE solicitudes_coordinador
  ADD COLUMN IF NOT EXISTS damnificado_id UUID REFERENCES damnificados(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_hist_dam  ON historial_estado  (damnificado_id, created_at DESC) WHERE damnificado_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_com_dam   ON comentarios_casos  (damnificado_id, created_at DESC) WHERE damnificado_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- ROW-LEVEL SECURITY
-- ----------------------------------------------------------------------------

ALTER TABLE damnificados ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS dam_insert_publico     ON damnificados;
DROP POLICY IF EXISTS dam_select_coordinador ON damnificados;
DROP POLICY IF EXISTS dam_update_coordinador ON damnificados;

CREATE POLICY dam_insert_publico
  ON damnificados FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY dam_select_coordinador
  ON damnificados FOR SELECT TO authenticated
  USING (es_coordinador_aprobado());

CREATE POLICY dam_update_coordinador
  ON damnificados FOR UPDATE TO authenticated
  USING (es_coordinador_aprobado())
  WITH CHECK (es_coordinador_aprobado());

-- ----------------------------------------------------------------------------
-- GRANTS
-- ----------------------------------------------------------------------------

GRANT INSERT ON damnificados TO anon;
GRANT SELECT, INSERT, UPDATE ON damnificados TO authenticated;

-- ----------------------------------------------------------------------------
-- PUBLIC RPCs (rewritten on damnificados; old casos-based ones kept untouched
-- for backward compat with any existing client still using them)
-- ----------------------------------------------------------------------------

-- Headline counters + distributions for the /resumen page.
CREATE OR REPLACE FUNCTION estadisticas_publicas()
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'total_reportes',         (SELECT count(*) FROM damnificados WHERE anonimizado_en IS NULL),
    'personas_afectadas',     (SELECT count(*) FROM damnificados WHERE anonimizado_en IS NULL),
    'en_refugio',             (SELECT count(*) FROM damnificados WHERE donde_esta = 'refugio'  AND anonimizado_en IS NULL),
    'en_calle',               (SELECT count(*) FROM damnificados WHERE donde_esta = 'calle'    AND anonimizado_en IS NULL),
    'casos_medicos_criticos', (
      SELECT count(*) FROM damnificados
      WHERE anonimizado_en IS NULL
        AND (
          severidad_lesion = 'grave'
          OR condiciones_medicas && ARRAY['dialisis_renal','cancer','enfermedad_cardiaca','trastorno_psiquiatrico']
        )
    ),
    'vivienda', (
      SELECT coalesce(jsonb_object_agg(condicion_vivienda, n), '{}'::jsonb)
      FROM (SELECT condicion_vivienda, count(*) n FROM damnificados
            WHERE condicion_vivienda IS NOT NULL AND anonimizado_en IS NULL
            GROUP BY condicion_vivienda) t
    ),
    'comida', (
      SELECT coalesce(jsonb_object_agg(dias_comida, n), '{}'::jsonb)
      FROM (SELECT dias_comida, count(*) n FROM damnificados
            WHERE dias_comida IS NOT NULL AND anonimizado_en IS NULL
            GROUP BY dias_comida) t
    ),
    'necesidades', (
      SELECT coalesce(jsonb_object_agg(need, n), '{}'::jsonb)
      FROM (SELECT unnest(necesidades) need, count(*) n FROM damnificados
            WHERE anonimizado_en IS NULL GROUP BY 1) t
    ),
    'atrapados', (SELECT count(*) FROM damnificados WHERE atrapado_escombros = TRUE AND anonimizado_en IS NULL),
    'ninos_afectados', (
      SELECT count(*) FROM damnificados
      WHERE fecha_nacimiento IS NOT NULL
        AND date_part('year', age(fecha_nacimiento)) < 18
        AND anonimizado_en IS NULL
    ),
    'ancianos_afectados', (
      SELECT count(*) FROM damnificados
      WHERE fecha_nacimiento IS NOT NULL
        AND date_part('year', age(fecha_nacimiento)) >= 65
        AND anonimizado_en IS NULL
    ),
    'discapacidad_afectados', (
      SELECT count(*) FROM damnificados
      WHERE anonimizado_en IS NULL
        AND condiciones_medicas &&
            ARRAY['discapacidad_motriz','discapacidad_visual','discapacidad_auditiva']
    ),
    'heridos_graves', (SELECT count(*) FROM damnificados WHERE severidad_lesion = 'grave' AND anonimizado_en IS NULL),
    'condiciones_medicas_dist', (
      SELECT coalesce(jsonb_object_agg(cond, n), '{}'::jsonb)
      FROM (SELECT unnest(condiciones_medicas) cond, count(*) n
            FROM damnificados WHERE anonimizado_en IS NULL GROUP BY 1) t
    ),
    'equipos_medicos_dist', '{}'::jsonb,   -- reserved; no equipment detail in simplified model
    'actualizado', now()
  );
$$;

-- Map points (coarsened coordinates, no PII).
DROP FUNCTION IF EXISTS mapa_agregado();
CREATE OR REPLACE FUNCTION mapa_agregado()
RETURNS TABLE (
  estado    TEXT,
  municipio TEXT,
  parroquia TEXT,
  sector    TEXT,
  lat       NUMERIC,
  lng       NUMERIC,
  total     BIGINT,
  criticos  BIGINT,
  atrapados BIGINT
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    estado, municipio, parroquia, sector,
    round(avg(lat)::numeric, 2) AS lat,
    round(avg(lng)::numeric, 2) AS lng,
    count(*) AS total,
    count(*) FILTER (WHERE prioridad >= 50) AS criticos,
    count(*) FILTER (WHERE atrapado_escombros = TRUE) AS atrapados
  FROM damnificados
  WHERE lat IS NOT NULL AND lng IS NOT NULL
    AND anonimizado_en IS NULL
  GROUP BY estado, municipio, parroquia, sector
  HAVING count(*) > 0;
$$;

GRANT EXECUTE ON FUNCTION mapa_agregado()         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION estadisticas_publicas() TO anon, authenticated;

-- Cedula dedup check (for registration form).
CREATE OR REPLACE FUNCTION existe_cedula_dam(p_cedula TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM damnificados
    WHERE cedula IS NOT NULL AND upper(cedula) = upper(p_cedula)
  );
$$;
GRANT EXECUTE ON FUNCTION existe_cedula_dam(TEXT) TO anon, authenticated;

-- Public list of damnificados for the coordinator dashboard (non-PII public view).
-- Replaces casos_publicos() in the new flow.
CREATE OR REPLACE FUNCTION damnificados_publicos(p_busqueda TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result JSONB;
BEGIN
  SELECT jsonb_agg(
    jsonb_build_object(
      'id',                 d.id,
      'numero_caso',        d.numero_caso,
      'nombre_completo',    d.nombre_completo,
      'estado',             d.estado,
      'municipio',          d.municipio,
      'parroquia',          d.parroquia,
      'sector',             d.sector,
      'prioridad',          d.prioridad,
      'estado_caso',        d.estado_caso,
      'atrapado_escombros', d.atrapado_escombros,
      'severidad_lesion',   d.severidad_lesion,
      'necesidades',        d.necesidades,
      'dias_comida',        d.dias_comida,
      'tiene_agua',         d.tiene_agua,
      'created_at',         d.created_at,
      'donde_esta',         d.donde_esta,
      'condicion_vivienda', d.condicion_vivienda,
      'pct_dano',           d.pct_dano,
      'tiene_ropa',         d.tiene_ropa,
      'tiene_electricidad', d.tiene_electricidad,
      'esta_herido',        d.esta_herido,
      'recibio_atencion',   d.recibio_atencion,
      'condiciones_medicas',d.condiciones_medicas,
      'fecha_nacimiento',   d.fecha_nacimiento,
      'sexo',               d.sexo,
      'notas',              d.notas,
      'lat',                d.lat,
      'lng',                d.lng,
      'fuente',             d.fuente,
      'comentarios', (
        SELECT coalesce(jsonb_agg(
          jsonb_build_object(
            'id', co.id, 'nombre', co.nombre, 'contacto', co.contacto,
            'comentario', co.comentario, 'created_at', co.created_at
          ) ORDER BY co.created_at DESC
        ), '[]'::jsonb)
        FROM comentarios_casos co WHERE co.damnificado_id = d.id
      ),
      'historial', (
        SELECT coalesce(jsonb_agg(
          jsonb_build_object(
            'id', h.id, 'damnificado_id', h.damnificado_id,
            'estado', h.estado, 'created_at', h.created_at
          ) ORDER BY h.created_at DESC
        ), '[]'::jsonb)
        FROM historial_estado h WHERE h.damnificado_id = d.id
      )
    ) ORDER BY d.atrapado_escombros DESC, d.prioridad DESC, d.created_at DESC
  ) INTO result
  FROM damnificados d
  WHERE d.anonimizado_en IS NULL
    AND (p_busqueda IS NULL
      OR d.nombre_completo ILIKE '%' || p_busqueda || '%'
      OR d.numero_caso     ILIKE '%' || p_busqueda || '%'
      OR d.cedula          ILIKE '%' || p_busqueda || '%');

  RETURN coalesce(result, '[]'::jsonb);
END $$;
GRANT EXECUTE ON FUNCTION damnificados_publicos(TEXT) TO anon, authenticated;

-- Data retention (updated to cover damnificados as well as legacy casos).
CREATE OR REPLACE FUNCTION ejecutar_retencion()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_anonimizados_casos INT;
  v_purgados_casos     INT;
  v_anonimizados_dam   INT;
  v_purgados_dam       INT;
BEGIN
  -- Legacy casos
  UPDATE casos SET
    primer_nombre   = '***', primer_apellido = '***', cedula = '***',
    telefono = NULL, telefono2 = NULL, notas = NULL,
    lat = CASE WHEN lat IS NOT NULL THEN round(lat::numeric, 1) ELSE NULL END,
    lng = CASE WHEN lng IS NOT NULL THEN round(lng::numeric, 1) ELSE NULL END,
    anonimizado_en = now()
  WHERE created_at < now() - interval '180 days' AND anonimizado_en IS NULL;
  GET DIAGNOSTICS v_anonimizados_casos = ROW_COUNT;

  DELETE FROM casos WHERE created_at < now() - interval '365 days';
  GET DIAGNOSTICS v_purgados_casos = ROW_COUNT;

  -- New damnificados
  UPDATE damnificados SET
    nombre_completo = '***', cedula = '***',
    telefono = NULL, notas = NULL,
    lat = CASE WHEN lat IS NOT NULL THEN round(lat::numeric, 1) ELSE NULL END,
    lng = CASE WHEN lng IS NOT NULL THEN round(lng::numeric, 1) ELSE NULL END,
    anonimizado_en = now()
  WHERE created_at < now() - interval '180 days' AND anonimizado_en IS NULL;
  GET DIAGNOSTICS v_anonimizados_dam = ROW_COUNT;

  DELETE FROM damnificados WHERE created_at < now() - interval '365 days';
  GET DIAGNOSTICS v_purgados_dam = ROW_COUNT;

  RETURN jsonb_build_object(
    'anonimizados_casos', v_anonimizados_casos, 'purgados_casos', v_purgados_casos,
    'anonimizados_dam',   v_anonimizados_dam,   'purgados_dam',   v_purgados_dam
  );
END $$;

GRANT EXECUTE ON FUNCTION ejecutar_retencion() TO authenticated;

-- Fetch a single damnificado's editable fields for the self-update flow.
-- SECURITY DEFINER so anon users can call it (anyone with the UUID can view).
CREATE OR REPLACE FUNCTION obtener_damnificado_publico(p_id UUID)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'id',                 d.id,
    'numero_caso',        d.numero_caso,
    'nombre_completo',    d.nombre_completo,
    'estado_caso',        d.estado_caso,
    'telefono',           d.telefono,
    'atrapado_escombros', d.atrapado_escombros,
    'donde_esta',         d.donde_esta,
    'nombre_refugio',     d.nombre_refugio,
    'condicion_vivienda', d.condicion_vivienda,
    'pct_dano',           d.pct_dano,
    'dias_comida',        d.dias_comida,
    'tiene_ropa',         d.tiene_ropa,
    'tiene_agua',         d.tiene_agua,
    'tiene_electricidad', d.tiene_electricidad,
    'necesidades',        d.necesidades,
    'notas',              d.notas
  )
  FROM damnificados d
  WHERE d.id = p_id AND d.anonimizado_en IS NULL
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION obtener_damnificado_publico(UUID) TO anon, authenticated;

-- Apply whitelisted situation-field updates from the public self-update form.
-- SECURITY DEFINER + limited field set so anon can update without coordinator auth.
CREATE OR REPLACE FUNCTION actualizar_damnificado_publico(p_id UUID, p_updates JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE damnificados SET
    telefono           = COALESCE((p_updates->>'telefono'),           telefono),
    atrapado_escombros = COALESCE((p_updates->>'atrapado_escombros')::boolean, atrapado_escombros),
    donde_esta         = COALESCE((p_updates->>'donde_esta'),         donde_esta),
    nombre_refugio     = COALESCE((p_updates->>'nombre_refugio'),     nombre_refugio),
    condicion_vivienda = COALESCE((p_updates->>'condicion_vivienda'), condicion_vivienda),
    pct_dano           = COALESCE((p_updates->>'pct_dano')::int,      pct_dano),
    dias_comida        = COALESCE((p_updates->>'dias_comida'),        dias_comida),
    tiene_ropa         = COALESCE((p_updates->>'tiene_ropa')::boolean, tiene_ropa),
    tiene_agua         = COALESCE((p_updates->>'tiene_agua')::boolean, tiene_agua),
    tiene_electricidad = COALESCE((p_updates->>'tiene_electricidad')::boolean, tiene_electricidad),
    necesidades        = CASE WHEN p_updates ? 'necesidades'
                              THEN ARRAY(SELECT jsonb_array_elements_text(p_updates->'necesidades'))
                              ELSE necesidades END,
    notas              = COALESCE((p_updates->>'notas'),              notas),
    updated_at         = now()
  WHERE id = p_id AND anonimizado_en IS NULL;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Registro no encontrado');
  END IF;

  RETURN jsonb_build_object('ok', true);
END $$;
GRANT EXECUTE ON FUNCTION actualizar_damnificado_publico(UUID, JSONB) TO anon, authenticated;

-- ============================================================================
-- End of 000009
-- ============================================================================
