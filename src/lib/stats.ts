import { createPublicClient } from "@/lib/supabase/public";

/** Shape returned by the `estadisticas_publicas()` SQL function (zero PII). */
export type EstadisticasPublicas = {
  total_reportes: number;
  personas_afectadas: number;
  en_refugio: number;
  en_calle: number;
  casos_medicos_criticos: number;
  vivienda: Record<string, number>;
  comida: Record<string, number>;
  necesidades: Record<string, number>;
  atrapados: number;
  ninos_afectados: number;
  ancianos_afectados: number;
  discapacidad_afectados: number;
  heridos_graves: number;
  condiciones_medicas_dist: Record<string, number>;
  equipos_medicos_dist: Record<string, number>;
  actualizado: string;
};

/** One aggregated map point from `mapa_agregado()` (coordinates coarsened). */
export type MapaPunto = {
  estado: string | null;
  municipio: string | null;
  parroquia: string | null;
  sector: string | null;
  lat: number;
  lng: number;
  total: number;
  criticos: number;
  atrapados: number;
};

const EMPTY: EstadisticasPublicas = {
  total_reportes: 0,
  personas_afectadas: 0,
  en_refugio: 0,
  en_calle: 0,
  casos_medicos_criticos: 0,
  vivienda: {},
  comida: {},
  necesidades: {},
  atrapados: 0,
  ninos_afectados: 0,
  ancianos_afectados: 0,
  discapacidad_afectados: 0,
  heridos_graves: 0,
  condiciones_medicas_dist: {},
  equipos_medicos_dist: {},
  actualizado: new Date().toISOString(),
};

/**
 * Read public headline stats. Returns zeros (never throws) if the schema isn't
 * applied yet or Supabase is unreachable, so the landing page always renders.
 */
export async function getEstadisticas(): Promise<EstadisticasPublicas> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("estadisticas_publicas");
    if (error || !data) {
      if (error) console.error("estadisticas_publicas:", error.message);
      return EMPTY;
    }
    return { ...EMPTY, ...(data as EstadisticasPublicas) };
  } catch (e) {
    console.error("estadisticas_publicas threw:", e);
    return EMPTY;
  }
}

export async function getMapa(): Promise<MapaPunto[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("mapa_agregado");
    if (error || !data) {
      if (error) console.error("mapa_agregado:", error.message);
      return [];
    }
    return (data as MapaPunto[]).filter(
      (p) => typeof p.lat === "number" && typeof p.lng === "number",
    );
  } catch (e) {
    console.error("mapa_agregado threw:", e);
    return [];
  }
}
