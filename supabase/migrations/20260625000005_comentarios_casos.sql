-- Add public comments on cases. Any visitor can leave a comment with their
-- name (required), contact info (optional), and a comment text.

CREATE TABLE IF NOT EXISTS comentarios_casos (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id       UUID NOT NULL REFERENCES casos(id) ON DELETE CASCADE,
  nombre        TEXT NOT NULL,
  contacto      TEXT,
  comentario    TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comentarios_caso ON comentarios_casos (caso_id, created_at DESC);

ALTER TABLE comentarios_casos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS com_insert_publico ON comentarios_casos;
DROP POLICY IF EXISTS com_select_publico ON comentarios_casos;
CREATE POLICY com_insert_publico ON comentarios_casos FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY com_select_publico ON comentarios_casos FOR SELECT TO anon, authenticated USING (true);

GRANT SELECT, INSERT ON comentarios_casos TO anon;
GRANT SELECT, INSERT ON comentarios_casos TO authenticated;

-- Update casos_publicos to include comments in the response
CREATE OR REPLACE FUNCTION casos_publicos()
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', c.id,
      'numero_caso', c.numero_caso,
      'primer_nombre', c.primer_nombre,
      'primer_apellido', c.primer_apellido,
      'estado', c.estado,
      'municipio', c.municipio,
      'parroquia', c.parroquia,
      'sector', c.sector,
      'prioridad', c.prioridad,
      'estado_caso', c.estado_caso,
      'atrapado_escombros', c.atrapado_escombros,
      'severidad_lesion', c.severidad_lesion,
      'necesidades', c.necesidades,
      'dias_comida', c.dias_comida,
      'tiene_agua', c.tiene_agua,
      'created_at', c.created_at,
      'donde_esta', c.donde_esta,
      'condicion_vivienda', c.condicion_vivienda,
      'pct_dano', c.pct_dano,
      'tiene_ropa', c.tiene_ropa,
      'tiene_electricidad', c.tiene_electricidad,
      'esta_herido', c.esta_herido,
      'recibio_atencion', c.recibio_atencion,
      'num_ninos', c.num_ninos,
      'num_adultos', c.num_adultos,
      'num_ancianos', c.num_ancianos,
      'num_discapacidad', c.num_discapacidad,
      'fecha_nacimiento', c.fecha_nacimiento,
      'sexo', c.sexo,
      'notas', c.notas,
      'personas', (
        SELECT coalesce(jsonb_agg(
          jsonb_build_object(
            'id', p.id,
            'nombre', p.nombre,
            'fecha_nacimiento', p.fecha_nacimiento,
            'relacion', p.relacion,
            'tiene_discapacidad', p.tiene_discapacidad,
            'esta_herido', p.esta_herido,
            'severidad_lesion', p.severidad_lesion,
            'recibio_atencion', p.recibio_atencion
          )
        ), '[]'::jsonb)
        FROM personas_grupo p
        WHERE p.caso_id = c.id
      ),
      'condiciones', (
        SELECT coalesce(jsonb_agg(
          jsonb_build_object(
            'id', cm.id,
            'caso_id', cm.caso_id,
            'persona_grupo_id', cm.persona_grupo_id,
            'condiciones', cm.condiciones,
            'requiere_medicacion', cm.requiere_medicacion,
            'medicamentos', cm.medicamentos,
            'dias_medicacion', cm.dias_medicacion,
            'requiere_equipo', cm.requiere_equipo,
            'tipo_equipo', cm.tipo_equipo,
            'estado_equipo', cm.estado_equipo,
            'recibe_tratamiento', cm.recibe_tratamiento,
            'lugar_tratamiento', cm.lugar_tratamiento
          )
        ), '[]'::jsonb)
        FROM condiciones_medicas cm
        WHERE cm.caso_id = c.id
           OR cm.persona_grupo_id IN (SELECT id FROM personas_grupo WHERE caso_id = c.id)
      ),
      'comentarios', (
        SELECT coalesce(jsonb_agg(
          jsonb_build_object(
            'id', co.id,
            'nombre', co.nombre,
            'contacto', co.contacto,
            'comentario', co.comentario,
            'created_at', co.created_at
          ) ORDER BY co.created_at DESC
        ), '[]'::jsonb)
        FROM comentarios_casos co
        WHERE co.caso_id = c.id
      ),
      'historial', (
        SELECT coalesce(jsonb_agg(
          jsonb_build_object(
            'id', h.id,
            'caso_id', h.caso_id,
            'estado', h.estado,
            'created_at', h.created_at
          ) ORDER BY h.created_at DESC
        ), '[]'::jsonb)
        FROM historial_estado h
        WHERE h.caso_id = c.id
      )
    ) ORDER BY c.atrapado_escombros DESC, c.prioridad DESC, c.created_at DESC
  ) INTO result
  FROM casos c;

  RETURN coalesce(result, '[]'::jsonb);
END;
$$;

GRANT EXECUTE ON FUNCTION casos_publicos() TO anon, authenticated;
