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

export type PersonaGrupoDashboard = {
  id: string;
  caso_id: string;
  nombre: string;
  cedula: string | null;
  fecha_nacimiento: string | null;
  relacion: string | null;
  tiene_discapacidad: boolean | null;
  esta_herido: boolean | null;
  severidad_lesion: string | null;
  recibio_atencion: boolean | null;
};

export type CondicionMedicaDashboard = {
  id: string;
  caso_id: string | null;
  persona_grupo_id: string | null;
  condiciones: string[] | null;
  requiere_medicacion: boolean | null;
  medicamentos: string | null;
  dias_medicacion: string | null;
  requiere_equipo: boolean | null;
  tipo_equipo: string[] | null;
  estado_equipo: string | null;
  recibe_tratamiento: boolean | null;
  lugar_tratamiento: string | null;
};

export type HistorialEstadoDashboard = {
  id: string;
  caso_id: string;
  estado: EstadoCaso;
  nota: string | null;
  coordinador_id: string | null;
  created_at: string;
};

export type CasoDashboard = CasoDashboardBase & {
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
  num_ninos: number | null;
  num_adultos: number | null;
  num_ancianos: number | null;
  num_discapacidad: number | null;
  es_voluntario: boolean | null;
  nombre_voluntario: string | null;
  telefono_voluntario: string | null;
  org_voluntario: string | null;
  notas_internas: string | null;
  updated_at: string;
  personas: PersonaGrupoDashboard[];
  condiciones: CondicionMedicaDashboard[];
  historial: HistorialEstadoDashboard[];
};

export type DashboardPayload = {
  casos: CasoDashboard[];
};

/** Version of group person without PII for the public dashboard. */
export type PersonaGrupoPublico = {
  id: string;
  nombre: string;
  fecha_nacimiento: string | null;
  relacion: string | null;
  tiene_discapacidad: boolean | null;
  esta_herido: boolean | null;
  severidad_lesion: string | null;
  recibio_atencion: boolean | null;
};

/** Public case — same shape as CasoDashboard but with PII fields stripped. */
export type CasoPublico = CasoDashboardBase & {
  fecha_nacimiento: string | null;
  sexo: string | null;
  donde_esta: string | null;
  condicion_vivienda: string | null;
  pct_dano: number | null;
  tiene_ropa: boolean | null;
  tiene_electricidad: boolean | null;
  notas: string | null;
  esta_herido: boolean | null;
  recibio_atencion: boolean | null;
  num_ninos: number | null;
  num_adultos: number | null;
  num_ancianos: number | null;
  num_discapacidad: number | null;
  personas: PersonaGrupoPublico[];
  condiciones: CondicionMedicaDashboard[];
  comentarios: ComentarioCaso[];
  historial: HistorialEstadoDashboard[];
};

export type ComentarioCaso = {
  id: string;
  caso_id?: string;
  nombre: string;
  contacto: string | null;
  comentario: string;
  created_at: string;
};

export type PublicDashboardPayload = {
  casos: CasoPublico[];
};

export function casoTieneAlertaGps(caso: CasoDashboardBase): boolean {
  return caso.atrapado_escombros && (caso.lat == null || caso.lng == null);
}

/** Unified case type for the dashboard — PII fields are optional (only
 *  populated when the viewer is an authenticated coordinator). */
export type CasoDetail = {
  id: string;
  numero_caso: string;
  primer_nombre: string;
  primer_apellido: string;
  estado: string | null;
  municipio: string | null;
  parroquia: string | null;
  sector: string | null;
  prioridad: number;
  estado_caso: EstadoCaso;
  atrapado_escombros: boolean;
  severidad_lesion: string | null;
  necesidades: string[] | null;
  dias_comida: string | null;
  tiene_agua: boolean | null;
  created_at: string;
  donde_esta: string | null;
  condicion_vivienda: string | null;
  pct_dano: number | null;
  tiene_ropa: boolean | null;
  tiene_electricidad: boolean | null;
  notas: string | null;
  esta_herido: boolean | null;
  recibio_atencion: boolean | null;
  num_ninos: number | null;
  num_adultos: number | null;
  num_ancianos: number | null;
  num_discapacidad: number | null;
  fecha_nacimiento: string | null;
  sexo: string | null;
  /** PII — null when viewer is not an authenticated coordinator. */
  cedula: string | null;
  telefono: string | null;
  direccion: string | null;
  lat: number | null;
  lng: number | null;
  coordinador_id: string | null;
  notas_internas: string | null;
  telefono2: string | null;
  precision_gps: number | null;
  origen_ubicacion: string | null;
  nombre_refugio: string | null;
  es_voluntario: boolean | null;
  nombre_voluntario: string | null;
  telefono_voluntario: string | null;
  org_voluntario: string | null;
  updated_at: string | null;
  // Relations
  personas: PersonaGrupoPublico[];
  condiciones: CondicionMedicaDashboard[];
  comentarios: ComentarioCaso[];
  historial: HistorialEstadoDashboard[];
};

export function nombreCaso(caso: Pick<CasoDashboardBase, "primer_nombre" | "primer_apellido">): string {
  return [caso.primer_nombre, caso.primer_apellido].filter(Boolean).join(" ");
}
