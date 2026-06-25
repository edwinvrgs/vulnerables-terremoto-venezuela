-- ============================================================================
-- Plataforma de Ayuda a Víctimas — Terremoto Venezuela
-- Full database setup. Paste this whole file into the Supabase SQL Editor and
-- run it once. Safe to re-run (idempotent: drops/replaces functions, uses
-- IF NOT EXISTS for tables). Order matters; do not reorder sections.
--
-- Notes / deviations from docs/TECH_STACK.md:
--   * No STORED `edad` generated column. Postgres rejects generated columns
--     built on AGE()/CURRENT_DATE (not IMMUTABLE). Age is derived in queries
--     and the app from `fecha_nacimiento` instead.
--   * Priority score is computed by a single recompute path: the BEFORE trigger
--     on `casos` recomputes from the row's own fields + its group + medical
--     rows. Inserts/updates/deletes on the child tables simply "touch" the caso
--     (bump updated_at), which re-fires that recompute. One source of truth.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- One row per household / submission. Holds the primary victim inline.
CREATE TABLE IF NOT EXISTS casos (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_caso         TEXT UNIQUE NOT NULL,          -- e.g. VEN-2026-A3F2B1C4
  cedula              TEXT,                          -- dedup key (V-/E- + digits)
  primer_nombre       TEXT NOT NULL,
  primer_apellido     TEXT NOT NULL,
  telefono            TEXT,
  telefono2           TEXT,
  fecha_nacimiento    DATE,
  sexo                TEXT,                          -- masculino / femenino / prefiero_no_decir

  -- Location
  estado              TEXT,
  municipio           TEXT,
  parroquia           TEXT,
  sector              TEXT,
  direccion           TEXT,
  lat                 NUMERIC(10, 7),
  lng                 NUMERIC(10, 7),
  precision_gps       NUMERIC,                       -- accuracy in meters, if from device GPS
  origen_ubicacion    TEXT,                          -- gps / geocodificada / manual

  -- Current situation
  donde_esta          TEXT,                          -- casa / refugio / calle / familiar / otro
  nombre_refugio      TEXT,
  condicion_vivienda  TEXT,                          -- destruida / dano_grave / dano_moderado / dano_leve / sin_dano
  pct_dano            INT CHECK (pct_dano IS NULL OR (pct_dano BETWEEN 0 AND 100)),
  dias_comida         TEXT,                          -- 0 / 1 / 2-3 / 4-7 / mas
  tiene_ropa          BOOLEAN,
  tiene_agua          BOOLEAN,
  tiene_electricidad  BOOLEAN,
  necesidades         TEXT[] DEFAULT '{}',           -- agua / comida / ropa / medicamentos / ...
  notas               TEXT,

  -- Primary victim injury
  esta_herido         BOOLEAN DEFAULT FALSE,
  atrapado_escombros  BOOLEAN DEFAULT FALSE,         -- atrapado bajo escombros (triggers rescue priority)
  severidad_lesion    TEXT,                          -- leve / moderada / grave
  recibio_atencion    BOOLEAN,

  -- Group quick counts (denormalized convenience; detail in personas_grupo)
  num_ninos           INT DEFAULT 0,
  num_adultos         INT DEFAULT 0,
  num_ancianos        INT DEFAULT 0,
  num_discapacidad    INT DEFAULT 0,

  -- Reporter (volunteer-on-behalf)
  es_voluntario       BOOLEAN DEFAULT FALSE,
  nombre_voluntario   TEXT,
  telefono_voluntario TEXT,
  org_voluntario      TEXT,

  -- Status / triage / meta
  estado_caso         TEXT NOT NULL DEFAULT 'pendiente'
                        CHECK (estado_caso IN ('pendiente','asignado','en_camino','atendido','cerrado','duplicado')),
  prioridad           INT NOT NULL DEFAULT 0,        -- 0–100, computed by trigger
  coordinador_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notas_internas      TEXT,                          -- coordinators only (RLS)

  anonimizado_en      TIMESTAMPTZ,                       -- set when PII fields are blanked

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Additional group members (the primary victim is on `casos` itself).
CREATE TABLE IF NOT EXISTS personas_grupo (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id             UUID NOT NULL REFERENCES casos(id) ON DELETE CASCADE,
  nombre              TEXT NOT NULL,
  cedula              TEXT,
  fecha_nacimiento    DATE,
  relacion            TEXT,                          -- hijo / padre_madre / abuelo / conyuge / otro
  tiene_discapacidad  BOOLEAN DEFAULT FALSE,
  esta_herido         BOOLEAN DEFAULT FALSE,
  severidad_lesion    TEXT,
  recibio_atencion    BOOLEAN,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Chronic-condition sub-form. Attaches to EXACTLY ONE owner:
-- the primary victim (caso_id) OR a group member (persona_grupo_id).
CREATE TABLE IF NOT EXISTS condiciones_medicas (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id             UUID REFERENCES casos(id) ON DELETE CASCADE,
  persona_grupo_id    UUID REFERENCES personas_grupo(id) ON DELETE CASCADE,

  condiciones         TEXT[] DEFAULT '{}',           -- diabetes / hipertension / dialisis_renal / ...
  requiere_medicacion BOOLEAN DEFAULT FALSE,
  medicamentos        TEXT,
  dias_medicacion     TEXT,                          -- 0 / 1 / 2-3 / 4-7 / mas
  requiere_equipo     BOOLEAN DEFAULT FALSE,
  tipo_equipo         TEXT[] DEFAULT '{}',           -- oxigeno / silla_ruedas / cama_ortopedica / dialisis / otro
  estado_equipo       TEXT,                          -- disponible / danado / perdido
  recibe_tratamiento  BOOLEAN DEFAULT FALSE,
  lugar_tratamiento   TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT one_owner CHECK (
    (caso_id IS NOT NULL)::INT + (persona_grupo_id IS NOT NULL)::INT = 1
  )
);

-- Status audit log (coordinator workflow).
CREATE TABLE IF NOT EXISTS historial_estado (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id         UUID NOT NULL REFERENCES casos(id) ON DELETE CASCADE,
  estado          TEXT NOT NULL,
  nota            TEXT,
  coordinador_id  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Coordinator access requests (approved manually by the super-admin).
CREATE TABLE IF NOT EXISTS solicitudes_coordinador (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre        TEXT NOT NULL,
  organizacion  TEXT,
  email         TEXT NOT NULL,
  telefono      TEXT,
  mensaje       TEXT,
  estado        TEXT NOT NULL DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente','aprobada','rechazada')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Migration: add new column to existing deployments before indexes reference it (safe to re-run)
ALTER TABLE casos ADD COLUMN IF NOT EXISTS atrapado_escombros BOOLEAN DEFAULT FALSE;

-- Indexes for triage/filter/sort and dedup.
CREATE INDEX IF NOT EXISTS idx_casos_prioridad     ON casos (prioridad DESC);
CREATE INDEX IF NOT EXISTS idx_casos_estado_caso   ON casos (estado_caso);
CREATE INDEX IF NOT EXISTS idx_casos_ubicacion     ON casos (estado, municipio, parroquia);
CREATE INDEX IF NOT EXISTS idx_casos_cedula        ON casos (cedula);
CREATE INDEX IF NOT EXISTS idx_casos_created_at    ON casos (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_casos_atrapados     ON casos (atrapado_escombros) WHERE atrapado_escombros = TRUE;
CREATE INDEX IF NOT EXISTS idx_pg_caso             ON personas_grupo (caso_id);
CREATE INDEX IF NOT EXISTS idx_cm_caso             ON condiciones_medicas (caso_id);
CREATE INDEX IF NOT EXISTS idx_cm_persona          ON condiciones_medicas (persona_grupo_id);
CREATE INDEX IF NOT EXISTS idx_hist_caso           ON historial_estado (caso_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. PRIORITY SCORE (single recompute path)
-- ----------------------------------------------------------------------------

-- Score contributed by the caso's own fields. Pure function of the row.
CREATE OR REPLACE FUNCTION fn_caso_fields_score(c casos)
RETURNS INT
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE s INT := 0;
BEGIN
  -- Atrapado bajo escombros (highest single factor — triggers rescue priority)
  IF c.atrapado_escombros IS TRUE THEN s := s + 35; END IF;

  -- Injury severity (primary victim)
  IF    c.severidad_lesion = 'grave'    THEN s := s + 25;
  ELSIF c.severidad_lesion = 'moderada' THEN s := s + 12;
  ELSIF c.severidad_lesion = 'leve'     THEN s := s + 4;
  END IF;

  -- Days of food remaining (0 = max urgency)
  IF    c.dias_comida = '0'   THEN s := s + 15;
  ELSIF c.dias_comida = '1'   THEN s := s + 10;
  ELSIF c.dias_comida = '2-3' THEN s := s + 5;
  END IF;

  -- Housing condition
  IF    c.condicion_vivienda = 'destruida'  THEN s := s + 10;
  ELSIF c.condicion_vivienda = 'dano_grave' THEN s := s + 6;
  END IF;

  -- No potable water
  IF c.tiene_agua IS FALSE THEN s := s + 8; END IF;

  RETURN s;
END $$;

-- Score contributed by the caso's group members + medical conditions.
-- SECURITY DEFINER: called from the anon INSERT trigger but must read the
-- child tables (which anon cannot select). Returns only an integer — no PII.
CREATE OR REPLACE FUNCTION fn_grupo_medico_score(p_caso_id UUID)
RETURNS INT
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s INT := 0; r RECORD;
BEGIN
  -- Children (<18) or elders (65+) present in the group → flat boost
  IF EXISTS (
    SELECT 1 FROM personas_grupo g
    WHERE g.caso_id = p_caso_id
      AND g.fecha_nacimiento IS NOT NULL
      AND (date_part('year', age(g.fecha_nacimiento)) < 18
        OR date_part('year', age(g.fecha_nacimiento)) >= 65)
  ) THEN
    s := s + 8;
  END IF;

  -- Medical conditions across primary victim + all group members of this caso
  FOR r IN
    SELECT cm.*
    FROM condiciones_medicas cm
    LEFT JOIN personas_grupo g ON g.id = cm.persona_grupo_id
    WHERE cm.caso_id = p_caso_id OR g.caso_id = p_caso_id
  LOOP
    s := s + 6;  -- a chronic condition is present

    -- Medication urgency (running out)
    IF r.requiere_medicacion THEN
      IF    r.dias_medicacion = '0'   THEN s := s + 15;
      ELSIF r.dias_medicacion = '1'   THEN s := s + 8;
      ELSIF r.dias_medicacion = '2-3' THEN s := s + 4;
      END IF;
    END IF;

    -- Critical-condition boost: dialysis / cancer / cardiac / psychiatric
    IF r.condiciones && ARRAY['dialisis_renal','cancer','enfermedad_cardiaca','trastorno_psiquiatrico'] THEN
      s := s + 15;
    END IF;
  END LOOP;

  RETURN s;
END $$;

-- Generic updated_at trigger used by coordinator-review tables below.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- BEFORE INSERT/UPDATE on casos: recompute the full 0–100 score.
CREATE OR REPLACE FUNCTION trg_prioridad_caso()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;
  NEW.prioridad := LEAST(fn_caso_fields_score(NEW) + fn_grupo_medico_score(NEW.id), 100);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS prioridad_caso ON casos;
CREATE TRIGGER prioridad_caso
  BEFORE INSERT OR UPDATE ON casos
  FOR EACH ROW EXECUTE FUNCTION trg_prioridad_caso();

-- Child-table changes "touch" the parent caso, which re-fires the recompute.
-- SECURITY DEFINER so the anon submitter can touch the parent caso (anon has
-- no UPDATE on casos); the recompute then happens as the table owner.
CREATE OR REPLACE FUNCTION trg_touch_caso_from_grupo()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE casos SET updated_at = now()
    WHERE id = COALESCE(NEW.caso_id, OLD.caso_id);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS touch_caso_grupo ON personas_grupo;
CREATE TRIGGER touch_caso_grupo
  AFTER INSERT OR UPDATE OR DELETE ON personas_grupo
  FOR EACH ROW EXECUTE FUNCTION trg_touch_caso_from_grupo();

CREATE OR REPLACE FUNCTION trg_touch_caso_from_medica()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_caso UUID;
BEGIN
  v_caso := COALESCE(NEW.caso_id, OLD.caso_id);
  IF v_caso IS NULL THEN
    SELECT g.caso_id INTO v_caso FROM personas_grupo g
      WHERE g.id = COALESCE(NEW.persona_grupo_id, OLD.persona_grupo_id);
  END IF;
  IF v_caso IS NOT NULL THEN
    UPDATE casos SET updated_at = now() WHERE id = v_caso;
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS touch_caso_medica ON condiciones_medicas;
CREATE TRIGGER touch_caso_medica
  AFTER INSERT OR UPDATE OR DELETE ON condiciones_medicas
  FOR EACH ROW EXECUTE FUNCTION trg_touch_caso_from_medica();

-- Seed the initial status history row when a caso is created.
-- SECURITY DEFINER so the anonymous submitter can trigger it despite RLS.
CREATE OR REPLACE FUNCTION trg_historial_inicial()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO historial_estado (caso_id, estado, nota)
  VALUES (NEW.id, NEW.estado_caso, 'Reporte recibido');
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS historial_inicial ON casos;
CREATE TRIGGER historial_inicial
  AFTER INSERT ON casos
  FOR EACH ROW EXECUTE FUNCTION trg_historial_inicial();

-- ----------------------------------------------------------------------------
-- 3. ROW-LEVEL SECURITY
--    Public/anon may INSERT a submission (no account). Only authenticated
--    coordinators may read or update victim data. Public never SELECTs `casos`.
-- ----------------------------------------------------------------------------

ALTER TABLE casos                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE personas_grupo          ENABLE ROW LEVEL SECURITY;
ALTER TABLE condiciones_medicas     ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_estado        ENABLE ROW LEVEL SECURITY;
ALTER TABLE solicitudes_coordinador ENABLE ROW LEVEL SECURITY;

-- casos
DROP POLICY IF EXISTS casos_insert_publico        ON casos;
DROP POLICY IF EXISTS casos_select_coordinador    ON casos;
DROP POLICY IF EXISTS casos_update_coordinador    ON casos;
CREATE POLICY casos_insert_publico     ON casos FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY casos_select_coordinador ON casos FOR SELECT TO authenticated USING (true);
CREATE POLICY casos_update_coordinador ON casos FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- personas_grupo (submitted together with the caso)
DROP POLICY IF EXISTS pg_insert_publico     ON personas_grupo;
DROP POLICY IF EXISTS pg_select_coordinador ON personas_grupo;
DROP POLICY IF EXISTS pg_update_coordinador ON personas_grupo;
CREATE POLICY pg_insert_publico     ON personas_grupo FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY pg_select_coordinador ON personas_grupo FOR SELECT TO authenticated USING (true);
CREATE POLICY pg_update_coordinador ON personas_grupo FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- condiciones_medicas (submitted together with the caso)
DROP POLICY IF EXISTS cm_insert_publico     ON condiciones_medicas;
DROP POLICY IF EXISTS cm_select_coordinador ON condiciones_medicas;
DROP POLICY IF EXISTS cm_update_coordinador ON condiciones_medicas;
CREATE POLICY cm_insert_publico     ON condiciones_medicas FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY cm_select_coordinador ON condiciones_medicas FOR SELECT TO authenticated USING (true);
CREATE POLICY cm_update_coordinador ON condiciones_medicas FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- historial_estado (coordinator-only; initial row written by SECURITY DEFINER trigger)
DROP POLICY IF EXISTS hist_select_coordinador ON historial_estado;
DROP POLICY IF EXISTS hist_insert_coordinador ON historial_estado;
CREATE POLICY hist_select_coordinador ON historial_estado FOR SELECT TO authenticated USING (true);
CREATE POLICY hist_insert_coordinador ON historial_estado FOR INSERT TO authenticated WITH CHECK (true);

-- solicitudes_coordinador (anyone may request; coordinators read)
DROP POLICY IF EXISTS sol_insert_publico     ON solicitudes_coordinador;
DROP POLICY IF EXISTS sol_select_coordinador ON solicitudes_coordinador;
CREATE POLICY sol_insert_publico     ON solicitudes_coordinador FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY sol_select_coordinador ON solicitudes_coordinador FOR SELECT TO authenticated USING (true);

-- ----------------------------------------------------------------------------
-- 3b. TABLE PRIVILEGES (a policy is NOT a grant)
--    RLS only filters rows for roles that already hold the base privilege, so
--    anon/authenticated need explicit GRANTs. Anon gets INSERT only — it never
--    reads or updates these tables directly; the priority recompute and the
--    status-history write happen inside SECURITY DEFINER trigger functions.
-- ----------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT INSERT ON casos, personas_grupo, condiciones_medicas TO anon;
GRANT SELECT, INSERT, UPDATE ON casos, personas_grupo, condiciones_medicas TO authenticated;
GRANT INSERT ON solicitudes_coordinador TO anon;
GRANT SELECT, INSERT ON solicitudes_coordinador TO authenticated;
GRANT SELECT, INSERT, UPDATE ON historial_estado TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. PUBLIC AGGREGATES (zero PII) for the landing page
--    SECURITY DEFINER bypasses RLS but returns ONLY counts/aggregates.
-- ----------------------------------------------------------------------------

-- Headline counters + distributions for charts, as one JSON object.
CREATE OR REPLACE FUNCTION estadisticas_publicas()
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'total_reportes',         (SELECT count(*) FROM casos),
    'personas_afectadas',     (SELECT count(*) FROM casos) + (SELECT count(*) FROM personas_grupo),
    'en_refugio',             (SELECT count(*) FROM casos WHERE donde_esta = 'refugio'),
    'en_calle',               (SELECT count(*) FROM casos WHERE donde_esta = 'calle'),
    'casos_medicos_criticos', (
        SELECT count(DISTINCT c.id) FROM casos c
        LEFT JOIN condiciones_medicas cm ON cm.caso_id = c.id
        LEFT JOIN personas_grupo g ON g.caso_id = c.id
        LEFT JOIN condiciones_medicas cmg ON cmg.persona_grupo_id = g.id
        WHERE c.severidad_lesion = 'grave'
           OR cm.condiciones  && ARRAY['dialisis_renal','cancer','enfermedad_cardiaca','trastorno_psiquiatrico']
           OR cmg.condiciones && ARRAY['dialisis_renal','cancer','enfermedad_cardiaca','trastorno_psiquiatrico']
    ),
    'vivienda', (
        SELECT coalesce(jsonb_object_agg(condicion_vivienda, n), '{}'::jsonb)
        FROM (SELECT condicion_vivienda, count(*) n FROM casos
              WHERE condicion_vivienda IS NOT NULL GROUP BY condicion_vivienda) t
    ),
    'comida', (
        SELECT coalesce(jsonb_object_agg(dias_comida, n), '{}'::jsonb)
        FROM (SELECT dias_comida, count(*) n FROM casos
              WHERE dias_comida IS NOT NULL GROUP BY dias_comida) t
    ),
    'necesidades', (
        SELECT coalesce(jsonb_object_agg(need, n), '{}'::jsonb)
        FROM (SELECT unnest(necesidades) need, count(*) n FROM casos GROUP BY 1) t
    ),
    'atrapados',              (SELECT count(*)                        FROM casos WHERE atrapado_escombros = TRUE),
    'ninos_afectados',        (SELECT COALESCE(SUM(num_ninos),        0) FROM casos),
    'ancianos_afectados',     (SELECT COALESCE(SUM(num_ancianos),     0) FROM casos),
    'discapacidad_afectados', (SELECT COALESCE(SUM(num_discapacidad), 0) FROM casos),
    'heridos_graves',         (SELECT count(*)                        FROM casos WHERE severidad_lesion = 'grave'),
    'condiciones_medicas_dist', (
        SELECT COALESCE(jsonb_object_agg(cond, n), '{}'::jsonb)
        FROM (SELECT unnest(condiciones) cond, count(*) n
              FROM condiciones_medicas GROUP BY 1) t
    ),
    'equipos_medicos_dist', (
        SELECT COALESCE(jsonb_object_agg(equipo, n), '{}'::jsonb)
        FROM (SELECT unnest(tipo_equipo) equipo, count(*) n
              FROM condiciones_medicas
              WHERE tipo_equipo IS NOT NULL AND tipo_equipo <> '{}' GROUP BY 1) t
    ),
    'actualizado', now()
  );
$$;

-- Map points aggregated by sector with coarsened coordinates (no exact address).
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
    round(avg(lat)::numeric, 2) AS lat,   -- coarsen to ~1km so no home is pinpointed
    round(avg(lng)::numeric, 2) AS lng,
    count(*) AS total,
    count(*) FILTER (WHERE prioridad >= 50) AS criticos,
    count(*) FILTER (WHERE atrapado_escombros = TRUE) AS atrapados
  FROM casos
  WHERE lat IS NOT NULL AND lng IS NOT NULL
  GROUP BY estado, municipio, parroquia, sector
  HAVING count(*) > 0;
$$;

-- Public, reviewed found-person list for /encontrados. SECURITY DEFINER bypasses
-- RLS but returns ONLY coordinator-confirmed rows and a minimal public column set.
CREATE OR REPLACE FUNCTION personas_encontradas_publicas()
RETURNS TABLE (
  nombre_completo    TEXT,
  edad_aproximada    INT,
  estado             TEXT,
  municipio          TEXT,
  ubicacion_texto    TEXT,
  estado_hallazgo    TEXT,
  confianza          TEXT,
  fuente_url         TEXT,
  fuente_plataforma  TEXT,
  actualizado        TIMESTAMPTZ
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    p.nombre_completo,
    p.edad_aproximada,
    p.estado,
    p.municipio,
    p.ubicacion_texto,
    p.estado_hallazgo,
    p.confianza,
    f.url AS fuente_url,
    f.plataforma AS fuente_plataforma,
    p.updated_at AS actualizado
  FROM personas_encontradas p
  LEFT JOIN LATERAL (
    SELECT url, plataforma
    FROM fuentes_persona_encontrada
    WHERE persona_id = p.id
    ORDER BY created_at DESC
    LIMIT 1
  ) f ON TRUE
  WHERE p.estado_verificacion = 'confirmada'
  ORDER BY p.updated_at DESC
  LIMIT 500;
$$;

-- Expose ONLY aggregate/minimized public functions to anonymous visitors.
GRANT EXECUTE ON FUNCTION estadisticas_publicas() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION mapa_agregado()         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION personas_encontradas_publicas() TO anon, authenticated;

-- Lightweight dedup check for the registration form. Returns TRUE if a caso
-- already exists for this cédula. SECURITY DEFINER since anon can't read casos.
CREATE OR REPLACE FUNCTION existe_cedula(p_cedula TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM casos
    WHERE cedula IS NOT NULL AND upper(cedula) = upper(p_cedula)
  );
$$;
GRANT EXECUTE ON FUNCTION existe_cedula(TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. VICTIM SELF-UPDATE (capability-token model: cédula + case number)
--    anon can't SELECT/UPDATE casos directly; these SECURITY DEFINER functions
--    act as narrow capability-style gates.
-- ----------------------------------------------------------------------------

-- Read back the victim-visible fields for a case including group members.
-- No coordinator-internal data is returned.
CREATE OR REPLACE FUNCTION obtener_caso_propio(p_cedula TEXT, p_numero_caso TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caso JSONB;
BEGIN
  SELECT jsonb_build_object(
    'numero_caso',        c.numero_caso,
    'estado_caso',        c.estado_caso,
    'telefono',           coalesce(c.telefono, ''),
    'telefono2',          coalesce(c.telefono2, ''),
    'atrapado_escombros', coalesce(c.atrapado_escombros, false),
    'donde_esta',         coalesce(c.donde_esta, ''),
    'nombre_refugio',     coalesce(c.nombre_refugio, ''),
    'condicion_vivienda', coalesce(c.condicion_vivienda, ''),
    'pct_dano',           c.pct_dano,
    'dias_comida',        coalesce(c.dias_comida, ''),
    'tiene_ropa',         coalesce(c.tiene_ropa, false),
    'tiene_agua',         coalesce(c.tiene_agua, false),
    'tiene_electricidad', coalesce(c.tiene_electricidad, false),
    'necesidades',        coalesce(to_jsonb(c.necesidades), '[]'::jsonb),
    'notas',              coalesce(c.notas, ''),
    'updated_at',         c.updated_at,
    -- Group members with their medical conditions shaped for the form schema
    'personas', (
      SELECT coalesce(jsonb_agg(
        jsonb_build_object(
          'nombre',              coalesce(pg.nombre, ''),
          'cedula',              coalesce(pg.cedula, ''),
          'fecha_nacimiento',    coalesce(to_char(pg.fecha_nacimiento, 'YYYY-MM-DD'), ''),
          'relacion',            coalesce(pg.relacion, ''),
          'tiene_discapacidad',  coalesce(pg.tiene_discapacidad, false),
          'esta_herido',         coalesce(pg.esta_herido, false),
          'severidad_lesion',    coalesce(pg.severidad_lesion, ''),
          'recibio_atencion',    coalesce(pg.recibio_atencion, false),
          'tiene_condicion_cronica', cm.id IS NOT NULL,
          'medica', jsonb_build_object(
            'condiciones',        coalesce(to_jsonb(cm.condiciones),       '[]'::jsonb),
            'requiere_medicacion', coalesce(cm.requiere_medicacion,        false),
            'medicamentos',       coalesce(cm.medicamentos,                ''),
            'dias_medicacion',    coalesce(cm.dias_medicacion,             ''),
            'requiere_equipo',    coalesce(cm.requiere_equipo,             false),
            'tipo_equipo',        coalesce(to_jsonb(cm.tipo_equipo),       '[]'::jsonb),
            'estado_equipo',      coalesce(cm.estado_equipo,               ''),
            'recibe_tratamiento', coalesce(cm.recibe_tratamiento,          false),
            'lugar_tratamiento',  coalesce(cm.lugar_tratamiento,           '')
          )
        ) ORDER BY pg.created_at
      ), '[]'::jsonb)
      FROM personas_grupo pg
      LEFT JOIN condiciones_medicas cm ON cm.persona_grupo_id = pg.id
      WHERE pg.caso_id = c.id
    )
  ) INTO v_caso
  FROM casos c
  WHERE upper(c.cedula) = upper(p_cedula)
    AND c.numero_caso   = p_numero_caso;

  RETURN v_caso; -- NULL when not found
END;
$$;
GRANT EXECUTE ON FUNCTION obtener_caso_propio(TEXT, TEXT) TO anon, authenticated;

-- Update whitelisted situation fields and optionally replace group members.
-- Identity fields (nombre, apellido, cédula, fecha_nacimiento) are immutable.
CREATE OR REPLACE FUNCTION actualizar_caso(
  p_cedula       TEXT,
  p_numero_caso  TEXT,
  p_updates      JSONB
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id   UUID;
  v_elem RECORD;
  v_pid  UUID;
BEGIN
  SELECT id INTO v_id FROM casos
  WHERE upper(cedula) = upper(p_cedula)
    AND numero_caso   = p_numero_caso;

  IF v_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Caso no encontrado');
  END IF;

  -- Update whitelisted situation fields on the caso row
  UPDATE casos SET
    telefono           = CASE WHEN p_updates ? 'telefono'
                              THEN p_updates->>'telefono'           ELSE telefono END,
    telefono2          = CASE WHEN p_updates ? 'telefono2'
                              THEN p_updates->>'telefono2'          ELSE telefono2 END,
    atrapado_escombros = CASE WHEN p_updates ? 'atrapado_escombros'
                              THEN (p_updates->>'atrapado_escombros')::BOOLEAN
                              ELSE atrapado_escombros END,
    donde_esta         = CASE WHEN p_updates ? 'donde_esta'
                              THEN p_updates->>'donde_esta'         ELSE donde_esta END,
    nombre_refugio     = CASE WHEN p_updates ? 'nombre_refugio'
                              THEN p_updates->>'nombre_refugio'     ELSE nombre_refugio END,
    condicion_vivienda = CASE WHEN p_updates ? 'condicion_vivienda'
                              THEN p_updates->>'condicion_vivienda' ELSE condicion_vivienda END,
    pct_dano           = CASE WHEN p_updates ? 'pct_dano'
                              THEN (p_updates->>'pct_dano')::INT    ELSE pct_dano END,
    dias_comida        = CASE WHEN p_updates ? 'dias_comida'
                              THEN p_updates->>'dias_comida'        ELSE dias_comida END,
    tiene_ropa         = CASE WHEN p_updates ? 'tiene_ropa'
                              THEN (p_updates->>'tiene_ropa')::BOOLEAN        ELSE tiene_ropa END,
    tiene_agua         = CASE WHEN p_updates ? 'tiene_agua'
                              THEN (p_updates->>'tiene_agua')::BOOLEAN        ELSE tiene_agua END,
    tiene_electricidad = CASE WHEN p_updates ? 'tiene_electricidad'
                              THEN (p_updates->>'tiene_electricidad')::BOOLEAN ELSE tiene_electricidad END,
    necesidades        = CASE WHEN p_updates ? 'necesidades'
                              THEN ARRAY(SELECT jsonb_array_elements_text(p_updates->'necesidades'))
                              ELSE necesidades END,
    notas              = CASE WHEN p_updates ? 'notas'
                              THEN p_updates->>'notas'              ELSE notas END,
    updated_at         = now()
  WHERE id = v_id;

  -- Replace group members when personas array is provided
  IF p_updates ? 'personas' THEN
    -- Delete conditions for existing members (personas_grupo cascade would handle it,
    -- but condiciones_medicas FK is ON DELETE CASCADE so a single DELETE suffices)
    DELETE FROM personas_grupo WHERE caso_id = v_id;

    FOR v_elem IN SELECT value FROM jsonb_array_elements(p_updates->'personas')
    LOOP
      v_pid := gen_random_uuid();

      INSERT INTO personas_grupo (
        id, caso_id, nombre, cedula, fecha_nacimiento,
        relacion, tiene_discapacidad, esta_herido, severidad_lesion, recibio_atencion
      ) VALUES (
        v_pid,
        v_id,
        v_elem.value->>'nombre',
        NULLIF(v_elem.value->>'cedula', ''),
        CASE WHEN nullif(v_elem.value->>'fecha_nacimiento', '') IS NOT NULL
             THEN (v_elem.value->>'fecha_nacimiento')::DATE ELSE NULL END,
        NULLIF(v_elem.value->>'relacion', ''),
        coalesce((v_elem.value->>'tiene_discapacidad')::BOOLEAN, false),
        coalesce((v_elem.value->>'esta_herido')::BOOLEAN, false),
        NULLIF(v_elem.value->>'severidad_lesion', ''),
        coalesce((v_elem.value->>'recibio_atencion')::BOOLEAN, false)
      );

      IF coalesce((v_elem.value->>'tiene_condicion_cronica')::BOOLEAN, false) THEN
        INSERT INTO condiciones_medicas (
          persona_grupo_id,
          condiciones, requiere_medicacion, medicamentos, dias_medicacion,
          requiere_equipo, tipo_equipo, estado_equipo, recibe_tratamiento, lugar_tratamiento
        ) VALUES (
          v_pid,
          ARRAY(SELECT jsonb_array_elements_text(v_elem.value->'medica'->'condiciones')),
          coalesce((v_elem.value->'medica'->>'requiere_medicacion')::BOOLEAN, false),
          NULLIF(v_elem.value->'medica'->>'medicamentos', ''),
          NULLIF(v_elem.value->'medica'->>'dias_medicacion', ''),
          coalesce((v_elem.value->'medica'->>'requiere_equipo')::BOOLEAN, false),
          ARRAY(SELECT jsonb_array_elements_text(v_elem.value->'medica'->'tipo_equipo')),
          NULLIF(v_elem.value->'medica'->>'estado_equipo', ''),
          coalesce((v_elem.value->'medica'->>'recibe_tratamiento')::BOOLEAN, false),
          NULLIF(v_elem.value->'medica'->>'lugar_tratamiento', '')
        );
      END IF;
    END LOOP;
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;
GRANT EXECUTE ON FUNCTION actualizar_caso(TEXT, TEXT, JSONB) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. DATA RETENTION  (called weekly by Vercel Cron via /api/cron/retention)
--    Anonymize PII after 180 days; hard-delete after 365 days.
--    SECURITY DEFINER so the cron runs via the anon/public client without
--    needing a service-role key in app code.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION ejecutar_retencion()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_anonimizados INT;
  v_purgados     INT;
BEGIN
  -- Anonymize casos that are ≥ 180 days old and not yet anonymized.
  UPDATE casos SET
    primer_nombre  = '***',
    primer_apellido = '***',
    cedula         = '***',
    telefono       = NULL,
    telefono2      = NULL,
    notas          = NULL,
    -- Coarsen coordinates to ~10 km so map still works but no home is pinpointed.
    lat            = CASE WHEN lat IS NOT NULL THEN round(lat::numeric, 1) ELSE NULL END,
    lng            = CASE WHEN lng IS NOT NULL THEN round(lng::numeric, 1) ELSE NULL END,
    anonimizado_en = now()
  WHERE created_at  < now() - interval '180 days'
    AND anonimizado_en IS NULL;

  GET DIAGNOSTICS v_anonimizados = ROW_COUNT;

  -- Hard-delete casos that are ≥ 365 days old (child rows cascade).
  DELETE FROM casos
  WHERE created_at < now() - interval '365 days';

  GET DIAGNOSTICS v_purgados = ROW_COUNT;

  RETURN jsonb_build_object(
    'anonimizados', v_anonimizados,
    'purgados',     v_purgados
  );
END;
$$;

-- Called only by the cron API route (which supplies its own auth token).
-- anon can EXECUTE; the route's Bearer check is the real gate.
GRANT EXECUTE ON FUNCTION ejecutar_retencion() TO authenticated;


-- ----------------------------------------------------------------------------
-- 9. PERSONAS ENCONTRADAS / LOCALIZADAS (coordinator-reviewed)
-- ----------------------------------------------------------------------------
-- Public-source intelligence for found/localized people. Automated ingestion only
-- creates candidates; coordinators must verify before a person is treated as
-- confirmed. Keep this dashboard private because it can contain PII.

CREATE TABLE IF NOT EXISTS coordinadores (
  user_id     UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  rol         TEXT NOT NULL DEFAULT 'coordinador' CHECK (rol IN ('coordinador','admin')),
  activo      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE coordinadores ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_coordinator(user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(
    EXISTS (
      SELECT 1
      FROM coordinadores c
      WHERE c.user_id = is_coordinator.user_id
        AND c.activo = TRUE
    ),
    FALSE
  );
$$;

DROP POLICY IF EXISTS coord_select_self ON coordinadores;
CREATE POLICY coord_select_self ON coordinadores
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_coordinator(auth.uid()));

CREATE TABLE IF NOT EXISTS personas_encontradas (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre                TEXT,
  apellido              TEXT,
  nombre_completo       TEXT NOT NULL,
  edad_aproximada       INT CHECK (edad_aproximada IS NULL OR edad_aproximada BETWEEN 0 AND 120),
  estado                TEXT,
  municipio             TEXT,
  ubicacion_texto       TEXT,
  estado_hallazgo       TEXT NOT NULL DEFAULT 'por_verificar'
                          CHECK (estado_hallazgo IN ('por_verificar','encontrada','con_vida','en_refugio','hospitalizada','fallecida_confirmada')),
  confianza             TEXT NOT NULL DEFAULT 'baja'
                          CHECK (confianza IN ('baja','media','alta')),
  estado_verificacion   TEXT NOT NULL DEFAULT 'pendiente'
                          CHECK (estado_verificacion IN ('pendiente','confirmada','descartada','duplicada')),
  notas_internas        TEXT,
  reviewed_by           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at           TIMESTAMPTZ,
  review_decision_reason TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fuentes_persona_encontrada (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  persona_id            UUID NOT NULL REFERENCES personas_encontradas(id) ON DELETE CASCADE,
  plataforma            TEXT NOT NULL CHECK (plataforma IN ('google','x','instagram','facebook','tiktok','web','github_ocr','manual')),
  url                   TEXT NOT NULL CHECK (url ~* '^https?://'),
  autor                 TEXT,
  texto                 TEXT,
  publicado_en          TIMESTAMPTZ,
  detectado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
  hash_fuente           TEXT UNIQUE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS candidatos_persona_encontrada (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plataforma            TEXT NOT NULL CHECK (plataforma IN ('google','x','instagram','facebook','tiktok','web','github_ocr','manual')),
  url                   TEXT NOT NULL CHECK (url ~* '^https?://'),
  titulo                TEXT,
  texto                 TEXT,
  nombre_detectado      TEXT,
  ubicacion_detectada   TEXT,
  score_confianza       INT NOT NULL DEFAULT 0 CHECK (score_confianza BETWEEN 0 AND 100),
  estado_revision       TEXT NOT NULL DEFAULT 'pendiente'
                          CHECK (estado_revision IN ('pendiente','confirmada','descartada','duplicada')),
  hash_fuente           TEXT UNIQUE,
  raw                   JSONB NOT NULL DEFAULT '{}'::jsonb,
  reviewed_by           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at           TIMESTAMPTZ,
  review_decision_reason TEXT,
  expires_at            TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days'),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE personas_encontradas ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE personas_encontradas ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE personas_encontradas ADD COLUMN IF NOT EXISTS review_decision_reason TEXT;
ALTER TABLE candidatos_persona_encontrada ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE candidatos_persona_encontrada ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE candidatos_persona_encontrada ADD COLUMN IF NOT EXISTS review_decision_reason TEXT;
ALTER TABLE candidatos_persona_encontrada ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days');

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fuentes_persona_encontrada_url_http') THEN
    ALTER TABLE fuentes_persona_encontrada ADD CONSTRAINT fuentes_persona_encontrada_url_http CHECK (url ~* '^https?://') NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'candidatos_persona_encontrada_url_http') THEN
    ALTER TABLE candidatos_persona_encontrada ADD CONSTRAINT candidatos_persona_encontrada_url_http CHECK (url ~* '^https?://') NOT VALID;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_pe_nombre              ON personas_encontradas (nombre_completo);
CREATE INDEX IF NOT EXISTS idx_pe_estado_verificacion ON personas_encontradas (estado_verificacion);
CREATE INDEX IF NOT EXISTS idx_pe_ubicacion           ON personas_encontradas (estado, municipio);
CREATE INDEX IF NOT EXISTS idx_fpe_persona            ON fuentes_persona_encontrada (persona_id);
CREATE INDEX IF NOT EXISTS idx_cpe_revision_score     ON candidatos_persona_encontrada (estado_revision, score_confianza DESC);
CREATE INDEX IF NOT EXISTS idx_cpe_created_at         ON candidatos_persona_encontrada (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cpe_expires_at         ON candidatos_persona_encontrada (expires_at);

DROP TRIGGER IF EXISTS trg_personas_encontradas_updated_at ON personas_encontradas;
CREATE TRIGGER trg_personas_encontradas_updated_at
BEFORE UPDATE ON personas_encontradas
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_candidatos_persona_encontrada_updated_at ON candidatos_persona_encontrada;
CREATE TRIGGER trg_candidatos_persona_encontrada_updated_at
BEFORE UPDATE ON candidatos_persona_encontrada
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE personas_encontradas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fuentes_persona_encontrada ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidatos_persona_encontrada ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated read personas encontradas" ON personas_encontradas;
DROP POLICY IF EXISTS "authenticated write personas encontradas" ON personas_encontradas;
DROP POLICY IF EXISTS pe_select_coordinador ON personas_encontradas;
DROP POLICY IF EXISTS pe_insert_coordinador ON personas_encontradas;
DROP POLICY IF EXISTS pe_update_coordinador ON personas_encontradas;
CREATE POLICY pe_select_coordinador ON personas_encontradas
  FOR SELECT TO authenticated USING (is_coordinator(auth.uid()));
CREATE POLICY pe_insert_coordinador ON personas_encontradas
  FOR INSERT TO authenticated WITH CHECK (is_coordinator(auth.uid()));
CREATE POLICY pe_update_coordinador ON personas_encontradas
  FOR UPDATE TO authenticated USING (is_coordinator(auth.uid())) WITH CHECK (is_coordinator(auth.uid()));

DROP POLICY IF EXISTS "authenticated read fuentes persona encontrada" ON fuentes_persona_encontrada;
DROP POLICY IF EXISTS "authenticated write fuentes persona encontrada" ON fuentes_persona_encontrada;
DROP POLICY IF EXISTS fpe_select_coordinador ON fuentes_persona_encontrada;
DROP POLICY IF EXISTS fpe_insert_coordinador ON fuentes_persona_encontrada;
DROP POLICY IF EXISTS fpe_update_coordinador ON fuentes_persona_encontrada;
CREATE POLICY fpe_select_coordinador ON fuentes_persona_encontrada
  FOR SELECT TO authenticated USING (is_coordinator(auth.uid()));
CREATE POLICY fpe_insert_coordinador ON fuentes_persona_encontrada
  FOR INSERT TO authenticated WITH CHECK (is_coordinator(auth.uid()));
CREATE POLICY fpe_update_coordinador ON fuentes_persona_encontrada
  FOR UPDATE TO authenticated USING (is_coordinator(auth.uid())) WITH CHECK (is_coordinator(auth.uid()));

DROP POLICY IF EXISTS "authenticated read candidatos persona encontrada" ON candidatos_persona_encontrada;
DROP POLICY IF EXISTS "authenticated write candidatos persona encontrada" ON candidatos_persona_encontrada;
DROP POLICY IF EXISTS cpe_select_coordinador ON candidatos_persona_encontrada;
DROP POLICY IF EXISTS cpe_insert_coordinador ON candidatos_persona_encontrada;
DROP POLICY IF EXISTS cpe_update_coordinador ON candidatos_persona_encontrada;
CREATE POLICY cpe_select_coordinador ON candidatos_persona_encontrada
  FOR SELECT TO authenticated USING (is_coordinator(auth.uid()));
CREATE POLICY cpe_insert_coordinador ON candidatos_persona_encontrada
  FOR INSERT TO authenticated WITH CHECK (is_coordinator(auth.uid()));
CREATE POLICY cpe_update_coordinador ON candidatos_persona_encontrada
  FOR UPDATE TO authenticated USING (is_coordinator(auth.uid())) WITH CHECK (is_coordinator(auth.uid()));

GRANT SELECT ON coordinadores TO authenticated;
GRANT EXECUTE ON FUNCTION is_coordinator(UUID) TO authenticated;
GRANT SELECT, INSERT, UPDATE ON personas_encontradas TO authenticated;
GRANT SELECT, INSERT, UPDATE ON fuentes_persona_encontrada TO authenticated;
GRANT SELECT, INSERT, UPDATE ON candidatos_persona_encontrada TO authenticated;
-- ============================================================================
-- End of setup.
-- ============================================================================
