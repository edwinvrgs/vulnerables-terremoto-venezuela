export type EstadoCaso =
  | "pendiente"
  | "asignado"
  | "en_camino"
  | "atendido"
  | "cerrado"
  | "duplicado";

export type CasoDashboardBase = {
  id: string;
  numero_caso: string | null;
  nombre_completo: string;
  cedula: string | null;
  telefono: string | null;
  estado: string | null;
  municipio: string | null;
  parroquia: string | null;
  sector: string | null;
  direccion: string | null;
  lat: number | null;
  lng: number | null;
  prioridad: number;
  estado_caso: EstadoCaso;
  atrapado_escombros: boolean;
  severidad_lesion: string | null;
  necesidades: string[] | null;
  dias_comida: string | null;
  tiene_agua: boolean | null;
  created_at: string;
  coordinador_id: string | null;
  fuente: string | null;
};

export type FiltrosDashboard = {
  busqueda?: string;
  estado?: string;
  municipio?: string;
  estadoCaso?: EstadoCaso | "";
  necesidad?: string;
  atrapados?: boolean;
  criticos?: boolean;
  sinAsignar?: boolean;
  sinGps?: boolean;
};

export type PrioridadVisual = "critica" | "urgente" | "media" | "atendida" | "cerrada";

export const ESTADO_CASO_VALUES: EstadoCaso[] = [
  "pendiente",
  "asignado",
  "en_camino",
  "atendido",
  "cerrado",
  "duplicado",
];

export function ordenarCasosDashboard<T extends CasoDashboardBase>(casos: T[]): T[] {
  return [...casos].sort((a, b) => {
    if (a.atrapado_escombros !== b.atrapado_escombros) {
      return a.atrapado_escombros ? -1 : 1;
    }
    if ((b.prioridad ?? 0) !== (a.prioridad ?? 0)) {
      return (b.prioridad ?? 0) - (a.prioridad ?? 0);
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export function filtrarCasosDashboard<T extends CasoDashboardBase>(
  casos: T[],
  filtros: FiltrosDashboard,
): T[] {
  const busqueda = normalizar(filtros.busqueda);
  return casos.filter((caso) => {
    if (busqueda) {
      const texto = normalizar(
        [
          caso.numero_caso,
          caso.nombre_completo,
          caso.cedula,
          caso.estado,
          caso.municipio,
          caso.sector,
        ].join(" "),
      );
      if (!texto.includes(busqueda)) return false;
    }
    if (filtros.estadoCaso && caso.estado_caso !== filtros.estadoCaso) return false;
    if (filtros.estado && caso.estado !== filtros.estado) return false;
    if (filtros.municipio && caso.municipio !== filtros.municipio) return false;
    if (filtros.necesidad && !(caso.necesidades ?? []).includes(filtros.necesidad)) return false;
    if (filtros.atrapados && !caso.atrapado_escombros) return false;
    if (filtros.criticos && !esCasoCritico(caso)) return false;
    if (filtros.sinAsignar && caso.coordinador_id) return false;
    if (filtros.sinGps && tieneCoordenadas(caso)) return false;
    return true;
  });
}

export function esCasoCritico(caso: Pick<CasoDashboardBase, "prioridad" | "severidad_lesion">): boolean {
  return (caso.prioridad ?? 0) >= 50 || caso.severidad_lesion === "grave";
}

export function hayFiltrosDashboardActivos(filtros: FiltrosDashboard): boolean {
  return Boolean(
    normalizar(filtros.busqueda) ||
    filtros.estado ||
    filtros.municipio ||
    filtros.estadoCaso ||
    filtros.necesidad ||
    filtros.atrapados ||
    filtros.criticos ||
    filtros.sinAsignar ||
    filtros.sinGps,
  );
}

export function tieneCoordenadas(caso: Pick<CasoDashboardBase, "lat" | "lng">): boolean {
  return typeof caso.lat === "number" && typeof caso.lng === "number";
}

export function prioridadVisual(caso: CasoDashboardBase): PrioridadVisual {
  if (caso.estado_caso === "atendido") return "atendida";
  if (caso.estado_caso === "cerrado" || caso.estado_caso === "duplicado") return "cerrada";
  if (caso.atrapado_escombros || (caso.prioridad ?? 0) >= 70) return "critica";
  if ((caso.prioridad ?? 0) >= 40 || caso.severidad_lesion === "grave") return "urgente";
  return "media";
}

function normalizar(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("es-VE")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}
