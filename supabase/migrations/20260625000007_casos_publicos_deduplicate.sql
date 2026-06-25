-- Fix function overload conflict: drop both overloads and recreate a single
-- `casos_publicos(p_busqueda TEXT DEFAULT NULL)` with lat/lng.
-- Previous migration: 20260625000006_casos_publicos_location.sql

DROP FUNCTION IF EXISTS casos_publicos();
DROP FUNCTION IF EXISTS casos_publicos(TEXT);

CREATE OR REPLACE FUNCTION casos_publicos(p_busqueda TEXT DEFAULT NULL)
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
      'lat', c.lat,
      'lng', c.lng,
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
  FROM casos c
  WHERE (p_busqueda IS NULL
    OR c.primer_nombre ILIKE '%' || p_busqueda || '%'
    OR c.primer_apellido ILIKE '%' || p_busqueda || '%'
    OR c.numero_caso ILIKE '%' || p_busqueda || '%'
    OR c.cedula ILIKE '%' || p_busqueda || '%');

  RETURN coalesce(result, '[]'::jsonb);
END;
$$;

GRANT EXECUTE ON FUNCTION casos_publicos(TEXT) TO anon, authenticated;
