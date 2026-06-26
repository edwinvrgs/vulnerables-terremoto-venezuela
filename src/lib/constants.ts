/**
 * Canonical option sets for the platform. The `value` strings are the slugs
 * stored in Postgres (see supabase/schema.sql) — keep them in sync. `label`
 * is the Spanish text shown to users. Everything user-facing is Spanish.
 */

export type Option<T extends string = string> = { value: T; label: string };

/** Helper to pull just the value-union type out of an options array. */
type Values<T extends readonly Option[]> = T[number]["value"];

export const SEXO = [
  { value: "masculino", label: "Masculino" },
  { value: "femenino", label: "Femenino" },
  { value: "prefiero_no_decir", label: "Prefiero no decir" },
] as const satisfies readonly Option[];
export type Sexo = Values<typeof SEXO>;

export const SEVERIDAD_LESION = [
  { value: "leve", label: "Leve" },
  { value: "moderada", label: "Moderada" },
  { value: "grave", label: "Grave" },
] as const satisfies readonly Option[];
export type SeveridadLesion = Values<typeof SEVERIDAD_LESION>;

export const DONDE_ESTA = [
  { value: "casa", label: "En casa" },
  { value: "refugio", label: "En un refugio" },
  { value: "calle", label: "En la calle" },
  { value: "familiar", label: "En casa de un familiar" },
  { value: "hospital", label: "En un hospital" },
  { value: "otro", label: "Otro" },
] as const satisfies readonly Option[];
export type DondeEsta = Values<typeof DONDE_ESTA>;

export const CONDICION_VIVIENDA = [
  { value: "destruida", label: "Destruida" },
  { value: "dano_grave", label: "Daño grave" },
  { value: "dano_moderado", label: "Daño moderado" },
  { value: "dano_leve", label: "Daño leve" },
  { value: "sin_dano", label: "Sin daño" },
] as const satisfies readonly Option[];
export type CondicionVivienda = Values<typeof CONDICION_VIVIENDA>;

/** Shared scale for "days of food" and "days of medication remaining". */
export const DIAS_RESTANTES = [
  { value: "0", label: "Ninguno" },
  { value: "1", label: "1 día" },
  { value: "2-3", label: "2 a 3 días" },
  { value: "4-7", label: "4 a 7 días" },
  { value: "mas", label: "Más de una semana" },
] as const satisfies readonly Option[];
export type DiasRestantes = Values<typeof DIAS_RESTANTES>;

export const NECESIDADES = [
  { value: "agua", label: "Agua" },
  { value: "comida", label: "Comida" },
  { value: "ropa", label: "Ropa" },
  { value: "medicamentos", label: "Medicamentos" },
  { value: "combustible", label: "Combustible" },
  { value: "documentos", label: "Documentos" },
  { value: "herramientas", label: "Herramientas" },
  { value: "otro", label: "Otro" },
] as const satisfies readonly Option[];
export type Necesidad = Values<typeof NECESIDADES>;

export const RELACION = [
  { value: "hijo", label: "Hijo/a" },
  { value: "padre_madre", label: "Padre / Madre" },
  { value: "abuelo", label: "Abuelo/a" },
  { value: "conyuge", label: "Cónyuge" },
  { value: "otro", label: "Otro" },
] as const satisfies readonly Option[];
export type Relacion = Values<typeof RELACION>;

export const CONDICIONES_MEDICAS = [
  { value: "diabetes", label: "Diabetes" },
  { value: "hipertension", label: "Hipertensión" },
  { value: "asma", label: "Asma" },
  { value: "dialisis_renal", label: "Diálisis renal" },
  { value: "cancer", label: "Cáncer" },
  { value: "vih", label: "VIH" },
  { value: "enfermedad_cardiaca", label: "Enfermedad cardíaca" },
  { value: "epilepsia", label: "Epilepsia" },
  { value: "discapacidad_motriz", label: "Discapacidad motriz" },
  { value: "discapacidad_visual", label: "Discapacidad visual" },
  { value: "discapacidad_auditiva", label: "Discapacidad auditiva" },
  { value: "trastorno_psiquiatrico", label: "Trastorno psiquiátrico" },
  { value: "otro", label: "Otro" },
] as const satisfies readonly Option[];
export type CondicionMedica = Values<typeof CONDICIONES_MEDICAS>;

/** Conditions that boost triage priority (matches the SQL critical set). */
export const CONDICIONES_CRITICAS: CondicionMedica[] = [
  "dialisis_renal",
  "cancer",
  "enfermedad_cardiaca",
  "trastorno_psiquiatrico",
];

export const TIPO_EQUIPO = [
  { value: "oxigeno", label: "Oxígeno" },
  { value: "silla_ruedas", label: "Silla de ruedas" },
  { value: "cama_ortopedica", label: "Cama ortopédica" },
  { value: "dialisis", label: "Máquina de diálisis" },
  { value: "otro", label: "Otro" },
] as const satisfies readonly Option[];
export type TipoEquipo = Values<typeof TIPO_EQUIPO>;

export const ESTADO_EQUIPO = [
  { value: "disponible", label: "Disponible" },
  { value: "danado", label: "Dañado" },
  { value: "perdido", label: "Perdido" },
] as const satisfies readonly Option[];
export type EstadoEquipo = Values<typeof ESTADO_EQUIPO>;

/** Coordinator-side case status workflow. */
export const ESTADO_CASO = [
  { value: "pendiente", label: "Pendiente" },
  { value: "asignado", label: "Asignado" },
  { value: "en_camino", label: "En camino" },
  { value: "atendido", label: "Atendido" },
  { value: "cerrado", label: "Cerrado" },
  { value: "duplicado", label: "Duplicado" },
] as const satisfies readonly Option[];
export type EstadoCaso = Values<typeof ESTADO_CASO>;

/* -------------------------------------------------------------------------- */
/* Estructuras (reportes públicos de daño en infraestructura)                 */
/* Slugs en sync con supabase/estructuras.sql.                                */
/* -------------------------------------------------------------------------- */

export const CATEGORIA_ESTRUCTURA = [
  { value: "estructural", label: "Daño estructural" },
  { value: "via", label: "Vía bloqueada" },
  { value: "servicios", label: "Falla de servicios" },
  { value: "necesidad", label: "Necesidad urgente" },
  { value: "replica", label: "Réplica sentida" },
  { value: "otro", label: "Otro" },
] as const satisfies readonly Option[];
export type CategoriaEstructura = Values<typeof CATEGORIA_ESTRUCTURA>;

export const ESTADO_ESTRUCTURA = [
  { value: "colapsado", label: "Colapsado" },
  { value: "dano_parcial", label: "Daño parcial" },
  { value: "en_riesgo", label: "En riesgo" },
  { value: "evacuado", label: "Evacuado" },
] as const satisfies readonly Option[];
export type EstadoEstructura = Values<typeof ESTADO_ESTRUCTURA>;

/** Severidad 1–3 (coincide con el CHECK de la columna `severidad`). */
export const SEVERIDAD_ESTRUCTURA = [
  { value: "1", label: "Leve" },
  { value: "2", label: "Moderado" },
  { value: "3", label: "Grave" },
] as const satisfies readonly Option[];

/** Etiquetas del nivel de confianza derivado por la auto-moderación. */
export const NIVEL_CONFIANZA: Record<string, string> = {
  sin_verificar: "Sin verificar",
  confirmado: "Confirmado por la comunidad",
  reportado: "Reportado como incorrecto",
};

export type OrigenUbicacion = "gps" | "geocodificada" | "manual";

/** Look up a Spanish label for a stored slug, falling back to the slug. */
export function labelFor(
  options: readonly Option[],
  value: string | null | undefined,
): string {
  if (!value) return "";
  return options.find((o) => o.value === value)?.label ?? value;
}
