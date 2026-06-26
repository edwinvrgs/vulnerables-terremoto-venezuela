-- ============================================================================
-- Migration 000011: Public search RPC for damnificados
-- Needed because RLS blocks anon SELECT on the damnificados table directly.
-- This SECURITY DEFINER function returns only the fields required for search
-- results (no PII like telefono or direccion).
-- ============================================================================

CREATE OR REPLACE FUNCTION buscar_damnificados(p_q TEXT)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id',                d.id,
      'numero_caso',       d.numero_caso,
      'nombre_completo',   d.nombre_completo,
      'cedula',            d.cedula,
      'donde_esta',        d.donde_esta,
      'estado',            d.estado,
      'municipio',         d.municipio,
      'estado_caso',       d.estado_caso,
      'prioridad',         d.prioridad,
      'fuente_externa_id', d.fuente_externa_id,
      'created_at',        d.created_at
    ) ORDER BY d.prioridad DESC, d.created_at DESC
  ), '[]'::jsonb)
  FROM damnificados d
  WHERE d.anonimizado_en IS NULL
    AND (
      d.nombre_completo ILIKE '%' || p_q || '%'
      OR d.cedula        ILIKE '%' || p_q || '%'
      OR d.numero_caso   ILIKE '%' || p_q || '%'
    )
  LIMIT 20;
$$;

GRANT EXECUTE ON FUNCTION buscar_damnificados(TEXT) TO anon, authenticated;

-- ============================================================================
-- End of 000011
-- ============================================================================
