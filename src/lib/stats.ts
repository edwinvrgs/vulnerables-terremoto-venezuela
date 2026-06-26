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

export async function getEstadisticas(): Promise<EstadisticasPublicas> {
  return EMPTY;
}

export async function getMapa(): Promise<MapaPunto[]> {
  return [];
}
