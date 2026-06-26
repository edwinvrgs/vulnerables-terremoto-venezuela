-- ============================================================================
-- Galería pública de personas reportadas como desaparecidas/sin contacto.
--
-- `casos` es privada por diseño (PII, solo coordinadores) — ver schema.sql.
-- Para este caso de uso el equipo decidió explícitamente que SÍ debe ser
-- pública (foto, nombre, edad, última ubicación y contacto del reportero),
-- porque la prioridad es que la persona sea reconocida lo antes posible. Por
-- eso esta migración expone una *vista controlada* vía SECURITY DEFINER RPCs
-- en vez de abrir SELECT directo sobre `casos` — así nunca se filtran
-- columnas sensibles (cédula, datos médicos, notas internas, etc.) que no se
-- agreguen explícitamente a `listar_desaparecidos()`.
--
-- Additive + idempotent: seguro de re-ejecutar sobre bases ya creadas.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Ensure anonimizado_en exists on casos (added in retention migration;
--    guard here so 000008 is safe to run on instances that lack it).
-- ----------------------------------------------------------------------------

ALTER TABLE casos ADD COLUMN IF NOT EXISTS anonimizado_en TIMESTAMPTZ;

-- ----------------------------------------------------------------------------
-- 1. Columnas nuevas en `casos`
-- ----------------------------------------------------------------------------

ALTER TABLE casos ADD COLUMN IF NOT EXISTS edad INT
  CHECK (edad IS NULL OR edad BETWEEN 0 AND 130);

ALTER TABLE casos ADD COLUMN IF NOT EXISTS foto_url TEXT;

ALTER TABLE casos ADD COLUMN IF NOT EXISTS sin_contacto_desde TIMESTAMPTZ;

ALTER TABLE casos ADD COLUMN IF NOT EXISTS estado_busqueda TEXT NOT NULL DEFAULT 'sin_contacto'
  CHECK (estado_busqueda IN ('sin_contacto', 'localizado'));

-- Persona inconsciente al momento del reporte: cuando es TRUE, quien reporta
-- puede no conocer su historia médica, así que esos campos pasan a opcionales.
ALTER TABLE casos ADD COLUMN IF NOT EXISTS inconsciente BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_casos_estado_busqueda ON casos (estado_busqueda);

-- ----------------------------------------------------------------------------
-- 2. Foto de la persona — Supabase Storage
--    Mismo patrón que `estructuras-fotos`: bucket público de lectura, anon
--    solo puede INSERT (nunca update/delete), tamaño/tipo forzado en el
--    bucket. La imagen se comprime y se le quita el EXIF en el navegador
--    antes de subir (privacidad: borra el GPS embebido).
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('personas-fotos', 'personas-fotos', true, 5242880,
        ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS personas_fotos_insert ON storage.objects;
DROP POLICY IF EXISTS personas_fotos_select ON storage.objects;
CREATE POLICY personas_fotos_insert ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'personas-fotos');
CREATE POLICY personas_fotos_select ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'personas-fotos');

-- ----------------------------------------------------------------------------
-- 3. Listado público — SECURITY DEFINER: anon no puede SELECT `casos`
--    directamente, así que esta función actúa como una vista explícita.
--    Solo expone los campos necesarios para la galería pública.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION listar_desaparecidos()
RETURNS TABLE (
  numero_caso         TEXT,
  primer_nombre       TEXT,
  primer_apellido     TEXT,
  edad                INT,
  direccion           TEXT,
  estado              TEXT,
  municipio           TEXT,
  foto_url            TEXT,
  estado_busqueda     TEXT,
  sin_contacto_desde  TIMESTAMPTZ,
  nombre_voluntario   TEXT,
  telefono_voluntario TEXT,
  created_at          TIMESTAMPTZ
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    c.numero_caso, c.primer_nombre, c.primer_apellido, c.edad,
    c.direccion, c.estado, c.municipio, c.foto_url, c.estado_busqueda,
    c.sin_contacto_desde, c.nombre_voluntario, c.telefono_voluntario, c.created_at
  FROM casos c
  WHERE c.anonimizado_en IS NULL
  ORDER BY c.created_at DESC;
$$;
GRANT EXECUTE ON FUNCTION listar_desaparecidos() TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Marcar como localizada — requiere el número de caso (dado al reportar)
--    o el teléfono del reportero como verificación, para que no cualquiera
--    pueda marcar a alguien como encontrado por error o broma.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION marcar_localizado(p_numero_caso TEXT, p_codigo TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_actualizado BOOLEAN := FALSE;
BEGIN
  UPDATE casos
  SET estado_busqueda = 'localizado',
      updated_at = now()
  WHERE numero_caso = p_numero_caso
    AND (
      upper(numero_caso) = upper(p_codigo)
      OR regexp_replace(coalesce(telefono_voluntario, ''), '\D', '', 'g') =
         regexp_replace(coalesce(p_codigo, ''), '\D', '', 'g')
    )
    AND regexp_replace(coalesce(p_codigo, ''), '\D', '', 'g') <> ''
  RETURNING TRUE INTO v_actualizado;

  RETURN coalesce(v_actualizado, FALSE);
END;
$$;
GRANT EXECUTE ON FUNCTION marcar_localizado(TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- Fin de la migración de desaparecidos.
-- ============================================================================
