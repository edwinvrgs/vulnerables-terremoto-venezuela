import type { CasoDashboardBase, EstadoCaso } from "./dashboard-logic";

export type SolicitudCoordinador = {
  id: string;
  nombre: string;
  organizacion: string | null;
  email: string;
  telefono: string | null;
  mensaje: string | null;
  estado: "pendiente" | "aprobada" | "rechazada";
  created_at: string;
};

export type CondicionMedicaDashboard = {
  id: string;
  damnificado_id: string | null;
  condiciones: string[] | null;
};

export type HistorialEstadoDashboard = {
  id: string;
  damnificado_id: string | null;
  estado: EstadoCaso;
  nota: string | null;
  coordinador_id: string | null;
  created_at: string;
};

export type ComentarioCaso = {
  id: string;
  damnificado_id?: string;
  nombre: string;
  contacto: string | null;
  comentario: string;
  created_at: string;
};

export type DamnificadoDashboard = CasoDashboardBase & {
  telefono2: string | null;
  fecha_nacimiento: string | null;
  sexo: string | null;
  precision_gps: number | null;
  origen_ubicacion: string | null;
  donde_esta: string | null;
  nombre_refugio: string | null;
  condicion_vivienda: string | null;
  pct_dano: number | null;
  tiene_ropa: boolean | null;
  tiene_electricidad: boolean | null;
  notas: string | null;
  esta_herido: boolean | null;
  recibio_atencion: boolean | null;
  condiciones_medicas: string[] | null;
  es_voluntario: boolean | null;
  nombre_voluntario: string | null;
  telefono_voluntario: string | null;
  org_voluntario: string | null;
  notas_internas: string | null;
  updated_at: string;
  historial: HistorialEstadoDashboard[];
  comentarios: ComentarioCaso[];
};

/** @deprecated Use DamnificadoDashboard */
export type CasoDashboard = DamnificadoDashboard;

export type DashboardPayload = {
  casos: DamnificadoDashboard[];
};

/** Full detail type used in DashboardCasos (public view + coordinator view). */
export type CasoDetail = DamnificadoDashboard & {
  /** PII fields — null when viewer is not an authenticated coordinator. */
  cedula: string | null;
  telefono: string | null;
  direccion: string | null;
  lat: number | null;
  lng: number | null;
  coordinador_id: string | null;
  notas_internas: string | null;
};

export function casoTieneAlertaGps(caso: CasoDashboardBase): boolean {
  return caso.atrapado_escombros && (caso.lat == null || caso.lng == null);
}

export function nombreCaso(caso: Pick<CasoDashboardBase, "nombre_completo">): string {
  return caso.nombre_completo ?? "";
}
