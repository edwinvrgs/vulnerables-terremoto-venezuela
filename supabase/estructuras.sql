-- ============================================================================
-- Feature: ESTRUCTURAS (reportes públicos de daño en infraestructura)
-- Migración aditiva. Pegar este archivo completo en el SQL Editor de Supabase
-- y ejecutarlo una vez. Es idempotente (IF NOT EXISTS / CREATE OR REPLACE /
-- DROP POLICY antes de CREATE). No reordenar las secciones.
--
-- Qué resuelve
--   Las víctimas (`casos`) son datos PRIVADOS con PII: solo coordinadores leen.
--   Las ESTRUCTURAS son lo contrario: un edificio colapsado, una vía bloqueada
--   o una falla de servicios es información PÚBLICA y útil para toda la
--   comunidad. Por eso aquí el rol anónimo SÍ puede leer (a diferencia de
--   `casos`), pero nadie aprueba reportes a mano.
--
-- Auto-moderación comunitaria (sin validación manual)
--   La comunidad vota 👍 (sigue vigente / correcto) o 👎 (ya no / incorrecto) y
--   puede reportar abuso 🚩. De esos contadores se DERIVA todo, en columnas
--   generadas (una sola fuente de verdad, sin triggers de recálculo):
--     * nivel_confianza  → sin_verificar | confirmado | reportado
--     * auto_oculto       → true cuando la comunidad lo rechaza de forma sostenida
--   Permisivo para no frenar aportes legítimos (un voto nunca decide), pero
--   capaz de degradar y ocultar lo rechazado. Reversible: si vuelven los 👍,
--   revive. Los umbrales viven aquí y en src/lib/estructuras.ts — mantener en
--   sync.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLAS
-- ----------------------------------------------------------------------------

-- Un reporte de daño en una estructura / infraestructura.
CREATE TABLE IF NOT EXISTS estructuras (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  categoria             TEXT NOT NULL DEFAULT 'estructural'
                          CHECK (categoria IN ('estructural','via','servicios','necesidad','replica','otro')),
  titulo                TEXT NOT NULL,
  descripcion           TEXT,
  severidad             INT  NOT NULL DEFAULT 2 CHECK (severidad BETWEEN 1 AND 3),  -- 1 leve · 2 moderado · 3 grave
  -- Estado de la estructura (aplica sobre todo a categoria = 'estructural').
  estado_estructura     TEXT CHECK (estado_estructura IS NULL OR
                          estado_estructura IN ('colapsado','dano_parcial','en_riesgo','evacuado')),

  -- Ubicación
  estado                TEXT,                          -- estado del país (Spanish slug, libre)
  municipio             TEXT,
  zona                  TEXT,                          -- sector / barrio (texto libre)
  direccion             TEXT,
  lat                   NUMERIC(10, 7),
  lng                   NUMERIC(10, 7),
  ubicacion_aproximada  BOOLEAN NOT NULL DEFAULT FALSE,
  fuente                TEXT,                          -- origen del dato (medio, observación directa, etc.)

  -- Auto-moderación comunitaria (contadores escritos por las RPC).
  up_votos              INT NOT NULL DEFAULT 0,
  down_votos            INT NOT NULL DEFAULT 0,
  flags_abuso           INT NOT NULL DEFAULT 0,

  -- DERIVADO de los contadores. Columnas generadas = no hay forma de que queden
  -- desincronizadas y no hace falta un trigger de recálculo.
  --   reportado:      rechazo sostenido (pesa más, se evalúa primero)
  --   confirmado:     ≥3 👍 y los 👍 al menos duplican a los 👎
  --   sin_verificar:  por defecto
  nivel_confianza       TEXT GENERATED ALWAYS AS (
                          CASE
                            WHEN down_votos >= 3 AND down_votos >= up_votos THEN 'reportado'
                            WHEN up_votos   >= 3 AND up_votos   >= down_votos * 2 THEN 'confirmado'
                            ELSE 'sin_verificar'
                          END
                        ) STORED,
  --   se auto-oculta por ≥5 reportes de abuso, o cuando (👎 − 👍) ≥ 5.
  auto_oculto           BOOLEAN GENERATED ALWAYS AS (
                          flags_abuso >= 5 OR (down_votos - up_votos) >= 5
                        ) STORED,

  eliminado_en          TIMESTAMPTZ,                   -- soft delete (coordinador)
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un voto por (estructura, IP hasheada). Cambiar el voto sobrescribe el valor.
CREATE TABLE IF NOT EXISTS estructuras_votos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estructura_id   UUID NOT NULL REFERENCES estructuras(id) ON DELETE CASCADE,
  ip_hash         TEXT NOT NULL,
  valor           INT  NOT NULL CHECK (valor IN (-1, 1)),   -- +1 👍 · -1 👎
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (estructura_id, ip_hash)
);

-- Reportes de abuso. Un reporte por (estructura, teléfono hasheado): el hash de
-- teléfono actúa de "mini-usuario" anti-bot (nunca se guarda el teléfono real).
CREATE TABLE IF NOT EXISTS estructuras_flags (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estructura_id   UUID NOT NULL REFERENCES estructuras(id) ON DELETE CASCADE,
  ip_hash         TEXT,
  telefono_hash   TEXT NOT NULL,
  motivo          TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (estructura_id, telefono_hash)
);

-- Índices para el mapa / listados y filtros.
CREATE INDEX IF NOT EXISTS idx_estructuras_visibles  ON estructuras (created_at DESC)
                                                      WHERE eliminado_en IS NULL AND auto_oculto = FALSE;
CREATE INDEX IF NOT EXISTS idx_estructuras_categoria  ON estructuras (categoria);
CREATE INDEX IF NOT EXISTS idx_estructuras_severidad  ON estructuras (severidad DESC);
CREATE INDEX IF NOT EXISTS idx_estructuras_ubicacion  ON estructuras (estado, municipio);
CREATE INDEX IF NOT EXISTS idx_ev_estructura          ON estructuras_votos (estructura_id);
CREATE INDEX IF NOT EXISTS idx_ef_estructura          ON estructuras_flags (estructura_id);

-- ----------------------------------------------------------------------------
-- 2. ROW-LEVEL SECURITY
--    A diferencia de `casos`, las estructuras son información pública: anon
--    puede SELECT (solo las vivas y no auto-ocultas) e INSERT. Los votos y los
--    flags NO se tocan directo: van por las RPC SECURITY DEFINER de la sección 3
--    (anon no tiene grants sobre esas tablas), así nadie puede inflar contadores
--    ni leer los hashes de IP / teléfono.
-- ----------------------------------------------------------------------------

ALTER TABLE estructuras        ENABLE ROW LEVEL SECURITY;
ALTER TABLE estructuras_votos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE estructuras_flags  ENABLE ROW LEVEL SECURITY;

-- estructuras: lectura pública de lo visible; coordinadores ven todo.
DROP POLICY IF EXISTS est_select_publico       ON estructuras;
DROP POLICY IF EXISTS est_select_coordinador   ON estructuras;
DROP POLICY IF EXISTS est_insert_publico       ON estructuras;
DROP POLICY IF EXISTS est_update_coordinador   ON estructuras;
CREATE POLICY est_select_publico     ON estructuras FOR SELECT TO anon
  USING (eliminado_en IS NULL AND auto_oculto = FALSE);
CREATE POLICY est_select_coordinador ON estructuras FOR SELECT TO authenticated USING (true);
-- anon inserta con contadores en cero y sin marcar borrado (no puede pre-cocinar moderación).
CREATE POLICY est_insert_publico     ON estructuras FOR INSERT TO anon, authenticated
  WITH CHECK (up_votos = 0 AND down_votos = 0 AND flags_abuso = 0 AND eliminado_en IS NULL);
CREATE POLICY est_update_coordinador ON estructuras FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- votos / flags: solo coordinadores leen (auditoría). anon escribe vía RPC.
DROP POLICY IF EXISTS ev_select_coordinador ON estructuras_votos;
DROP POLICY IF EXISTS ef_select_coordinador ON estructuras_flags;
CREATE POLICY ev_select_coordinador ON estructuras_votos FOR SELECT TO authenticated USING (true);
CREATE POLICY ef_select_coordinador ON estructuras_flags FOR SELECT TO authenticated USING (true);

-- ----------------------------------------------------------------------------
-- 2b. PRIVILEGIOS (una policy no es un grant)
-- ----------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT ON estructuras TO anon;
GRANT SELECT, INSERT, UPDATE ON estructuras TO authenticated;
GRANT SELECT ON estructuras_votos, estructuras_flags TO authenticated;
-- anon NO recibe grants sobre votos/flags: solo los toca por las RPC de abajo.

-- ----------------------------------------------------------------------------
-- 3. RPC DE AUTO-MODERACIÓN (SECURITY DEFINER)
--    El hasheo de IP / teléfono se hace en el route handler de Next (Node), que
--    pasa aquí solo los hashes. Estas funciones corren como dueño de la tabla,
--    así anon puede votar / reportar sin grants directos sobre las tablas hijas.
-- ----------------------------------------------------------------------------

-- Registrar / cambiar un voto y devolver los contadores derivados.
CREATE OR REPLACE FUNCTION votar_estructura(
  p_estructura_id UUID,
  p_ip_hash       TEXT,
  p_valor         INT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_up INT; v_down INT; v_row estructuras;
BEGIN
  IF p_valor NOT IN (-1, 1) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Voto inválido');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM estructuras WHERE id = p_estructura_id AND eliminado_en IS NULL) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Estructura no encontrada');
  END IF;

  INSERT INTO estructuras_votos (estructura_id, ip_hash, valor)
  VALUES (p_estructura_id, p_ip_hash, p_valor)
  ON CONFLICT (estructura_id, ip_hash)
    DO UPDATE SET valor = EXCLUDED.valor, updated_at = now();

  SELECT count(*) FILTER (WHERE valor = 1),
         count(*) FILTER (WHERE valor = -1)
    INTO v_up, v_down
    FROM estructuras_votos WHERE estructura_id = p_estructura_id;

  UPDATE estructuras
     SET up_votos = v_up, down_votos = v_down, updated_at = now()
   WHERE id = p_estructura_id
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'ok', true,
    'up_votos', v_row.up_votos,
    'down_votos', v_row.down_votos,
    'nivel_confianza', v_row.nivel_confianza,
    'auto_oculto', v_row.auto_oculto
  );
END $$;
GRANT EXECUTE ON FUNCTION votar_estructura(UUID, TEXT, INT) TO anon, authenticated;

-- Registrar un reporte de abuso (idempotente por teléfono) y devolver el total.
CREATE OR REPLACE FUNCTION reportar_abuso_estructura(
  p_estructura_id UUID,
  p_ip_hash       TEXT,
  p_telefono_hash TEXT,
  p_motivo        TEXT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_flags INT;
BEGIN
  IF p_telefono_hash IS NULL OR p_telefono_hash = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Teléfono requerido');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM estructuras WHERE id = p_estructura_id AND eliminado_en IS NULL) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Estructura no encontrada');
  END IF;

  INSERT INTO estructuras_flags (estructura_id, ip_hash, telefono_hash, motivo)
  VALUES (p_estructura_id, p_ip_hash, p_telefono_hash, NULLIF(p_motivo, ''))
  ON CONFLICT (estructura_id, telefono_hash) DO NOTHING;

  SELECT count(*) INTO v_flags FROM estructuras_flags WHERE estructura_id = p_estructura_id;

  UPDATE estructuras SET flags_abuso = v_flags, updated_at = now()
   WHERE id = p_estructura_id;

  RETURN jsonb_build_object('ok', true, 'flags_abuso', v_flags);
END $$;
GRANT EXECUTE ON FUNCTION reportar_abuso_estructura(UUID, TEXT, TEXT, TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. RETENCIÓN (opcional)
--    Si ya usas /api/cron/retention, añade esta llamada para purgar estructuras
--    viejas. Las estructuras no tienen PII, así que solo se hace hard-delete.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION ejecutar_retencion_estructuras()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_purgados INT;
BEGIN
  DELETE FROM estructuras WHERE created_at < now() - interval '365 days';
  GET DIAGNOSTICS v_purgados = ROW_COUNT;
  RETURN jsonb_build_object('purgados', v_purgados);
END $$;
GRANT EXECUTE ON FUNCTION ejecutar_retencion_estructuras() TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. FOTO DEL REPORTE (opcional) — Supabase Storage
--    Una foto pública por estructura. La imagen se comprime y se le quita el
--    EXIF en el navegador antes de subir (privacidad: borra el GPS embebido).
--    El bucket es público de lectura (la info de daños es pública) y solo
--    permite INSERT a anon/authenticated — nunca update/delete. Límite de
--    tamaño y tipos forzado a nivel de bucket (no depende del cliente).
-- ----------------------------------------------------------------------------

-- Columna en estructuras (segura de re-ejecutar sobre BDs ya creadas).
ALTER TABLE estructuras ADD COLUMN IF NOT EXISTS foto_url TEXT;

-- Bucket: público, ≤3 MB, solo imágenes.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('estructuras-fotos', 'estructuras-fotos', true, 3145728,
        ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- anon puede SUBIR (insert) pero no modificar ni borrar; lectura pública.
DROP POLICY IF EXISTS est_fotos_insert ON storage.objects;
DROP POLICY IF EXISTS est_fotos_select ON storage.objects;
CREATE POLICY est_fotos_insert ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'estructuras-fotos');
CREATE POLICY est_fotos_select ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'estructuras-fotos');

-- ============================================================================
-- Fin de la migración de estructuras.
-- ============================================================================
