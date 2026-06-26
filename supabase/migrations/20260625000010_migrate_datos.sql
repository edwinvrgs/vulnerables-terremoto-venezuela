-- ============================================================================
-- Migration 000010: Migrate data from casos + personas_grupo → damnificados
-- Run AFTER 000009. Idempotent: uses INSERT ... WHERE NOT EXISTS guards.
-- Old tables (casos, personas_grupo, condiciones_medicas) are NOT dropped here.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Migrate primary victims from casos → damnificados
--    Skip rows already migrated (guard on id).
-- ----------------------------------------------------------------------------

INSERT INTO damnificados (
  id, numero_caso, nombre_completo, cedula, telefono,
  fecha_nacimiento, sexo,
  estado, municipio, parroquia, sector, direccion,
  lat, lng, precision_gps, origen_ubicacion,
  donde_esta, nombre_refugio,
  atrapado_escombros, esta_herido, severidad_lesion, recibio_atencion,
  condiciones_medicas,
  condicion_vivienda, pct_dano, dias_comida,
  tiene_agua, tiene_electricidad, tiene_ropa, necesidades, notas,
  estado_caso, prioridad, coordinador_id, notas_internas,
  es_voluntario, nombre_voluntario, telefono_voluntario, org_voluntario,
  fuente, created_at, updated_at, anonimizado_en
)
SELECT
  c.id,
  c.numero_caso,
  TRIM(COALESCE(c.primer_nombre, '') || ' ' || COALESCE(c.primer_apellido, '')),
  c.cedula,
  c.telefono,
  c.fecha_nacimiento,
  c.sexo,
  c.estado, c.municipio, c.parroquia, c.sector, c.direccion,
  c.lat, c.lng, c.precision_gps::NUMERIC, c.origen_ubicacion,
  c.donde_esta, c.nombre_refugio,
  COALESCE(c.atrapado_escombros, FALSE),
  c.esta_herido, c.severidad_lesion, c.recibio_atencion,
  -- Flatten conditions array from the linked condiciones_medicas row (if any)
  COALESCE(
    (SELECT cm.condiciones FROM condiciones_medicas cm
     WHERE cm.caso_id = c.id LIMIT 1),
    '{}'
  ),
  c.condicion_vivienda, c.pct_dano, c.dias_comida,
  c.tiene_agua, c.tiene_electricidad, c.tiene_ropa,
  COALESCE(c.necesidades, '{}'), c.notas,
  c.estado_caso, c.prioridad, c.coordinador_id, c.notas_internas,
  COALESCE(c.es_voluntario, FALSE),
  c.nombre_voluntario, c.telefono_voluntario, c.org_voluntario,
  'manual',
  c.created_at, c.updated_at, c.anonimizado_en
FROM casos c
WHERE NOT EXISTS (SELECT 1 FROM damnificados d WHERE d.id = c.id);

-- ----------------------------------------------------------------------------
-- 2. Migrate group members from personas_grupo → damnificados
--    Each member becomes an individual record inheriting the parent's location
--    and situation (they shared the same household).
-- ----------------------------------------------------------------------------

INSERT INTO damnificados (
  id, numero_caso, nombre_completo, cedula,
  fecha_nacimiento,
  -- Inherit parent's location
  estado, municipio, parroquia, sector, direccion, lat, lng,
  -- Inherit parent's situation
  donde_esta, nombre_refugio,
  condicion_vivienda, pct_dano, dias_comida,
  tiene_agua, tiene_electricidad, tiene_ropa,
  -- Member's own health info
  atrapado_escombros, esta_herido, severidad_lesion, recibio_atencion,
  condiciones_medicas,
  estado_caso, notas, fuente, created_at, updated_at
)
SELECT
  pg.id,
  NULL,   -- no numero_caso for group members
  pg.nombre,
  pg.cedula,
  pg.fecha_nacimiento,
  c.estado, c.municipio, c.parroquia, c.sector, c.direccion, c.lat, c.lng,
  c.donde_esta, c.nombre_refugio,
  c.condicion_vivienda, c.pct_dano, c.dias_comida,
  c.tiene_agua, c.tiene_electricidad, c.tiene_ropa,
  FALSE,  -- atrapado_escombros: inherit if needed
  COALESCE(pg.esta_herido, FALSE), pg.severidad_lesion, pg.recibio_atencion,
  COALESCE(
    (SELECT cm.condiciones FROM condiciones_medicas cm
     WHERE cm.persona_grupo_id = pg.id LIMIT 1),
    '{}'
  ),
  c.estado_caso,
  'Migrado de grupo familiar — caso ' || c.numero_caso
    || CASE WHEN pg.relacion IS NOT NULL THEN ' (' || pg.relacion || ')' ELSE '' END,
  'manual',
  pg.created_at, pg.created_at
FROM personas_grupo pg
JOIN casos c ON c.id = pg.caso_id
WHERE NOT EXISTS (SELECT 1 FROM damnificados d WHERE d.id = pg.id);

-- ----------------------------------------------------------------------------
-- 3. Backfill damnificado_id on historial_estado and comentarios_casos
--    Only for rows that reference a caso that was migrated (all of them).
-- ----------------------------------------------------------------------------

UPDATE historial_estado h
SET damnificado_id = h.caso_id
WHERE h.damnificado_id IS NULL
  AND h.caso_id IS NOT NULL
  AND EXISTS (SELECT 1 FROM damnificados d WHERE d.id = h.caso_id);

UPDATE comentarios_casos cc
SET damnificado_id = cc.caso_id
WHERE cc.damnificado_id IS NULL
  AND cc.caso_id IS NOT NULL
  AND EXISTS (SELECT 1 FROM damnificados d WHERE d.id = cc.caso_id);

-- ============================================================================
-- End of 000010
-- ============================================================================
