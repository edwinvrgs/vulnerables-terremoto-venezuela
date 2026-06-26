import { z } from "zod";
import {
  CATEGORIA_ESTRUCTURA,
  CONDICION_VIVIENDA,
  CONDICIONES_MEDICAS,
  DIAS_RESTANTES,
  DONDE_ESTA,
  ESTADO_EQUIPO,
  ESTADO_ESTRUCTURA,
  NECESIDADES,
  type Option,
  RELACION,
  SEVERIDAD_LESION,
  SEXO,
  TIPO_EQUIPO,
} from "./constants";

/* -------------------------------------------------------------------------- */
/* Field helpers                                                              */
/* -------------------------------------------------------------------------- */

const values = (opts: readonly Option[]) => opts.map((o) => o.value);

/** A required <select>: empty string fails with a Spanish message. */
function requiredSelect(opts: readonly Option[], msg = "Selecciona una opción") {
  const allowed = values(opts);
  return z.string().refine((v) => allowed.includes(v), { message: msg });
}

/** An optional <select>: empty is fine, otherwise must be a known value. */
function optionalSelect(opts: readonly Option[]) {
  const allowed = values(opts);
  return z
    .string()
    .optional()
    .refine((v) => !v || allowed.includes(v), { message: "Valor inválido" });
}

/** A multi-select / checkbox group. */
function multiSelect(opts: readonly Option[]) {
  const allowed = values(opts);
  return z.array(z.string().refine((v) => allowed.includes(v)));
}

// Numeric fields are always fed real numbers — damage % via a range slider and
// GPS coords via setValue — so we use concrete number schemas (no z.coerce/
// z.preprocess, which would widen the Zod *input* type to `unknown` and fight
// react-hook-form's typing).

const cedulaRegex = /^[VE]-?\d{5,9}$/i;

/** Strip the optional dash and uppercase — always stored as "V12345678". */
export function normalizeCedula(v: string): string {
  return v.toUpperCase().replace(/-/g, "");
}

const cedulaOptional = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || cedulaRegex.test(v), "Formato inválido. Ej: V12345678");

const telefonoOptional = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || v.replace(/\D/g, "").length >= 7, "Teléfono inválido");

const pastDateOptional = z
  .string()
  .optional()
  .refine((v) => {
    if (!v) return true;
    const d = new Date(v);
    return !Number.isNaN(d.getTime()) && d <= new Date();
  }, "Fecha inválida");

/* -------------------------------------------------------------------------- */
/* Medical sub-form (per person)                                              */
/* -------------------------------------------------------------------------- */

export const medicaSchema = z
  .object({
    condiciones: multiSelect(CONDICIONES_MEDICAS),
    requiere_medicacion: z.boolean(),
    medicamentos: z.string().optional(),
    dias_medicacion: optionalSelect(DIAS_RESTANTES),
    requiere_equipo: z.boolean(),
    tipo_equipo: multiSelect(TIPO_EQUIPO),
    estado_equipo: optionalSelect(ESTADO_EQUIPO),
    recibe_tratamiento: z.boolean(),
    lugar_tratamiento: z.string().optional(),
  })
  .superRefine((m, ctx) => {
    if (m.requiere_medicacion && !m.dias_medicacion) {
      ctx.addIssue({
        code: "custom",
        path: ["dias_medicacion"],
        message: "Indica cuántos días de medicación quedan",
      });
    }
    if (m.requiere_equipo && m.tipo_equipo.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["tipo_equipo"],
        message: "Selecciona al menos un equipo",
      });
    }
  });

export type Medica = z.infer<typeof medicaSchema>;

/** Reusable injury + chronic-condition block (shared by victim and members). */
const saludRefine = (
  data: {
    esta_herido: boolean;
    severidad_lesion?: string;
    tiene_condicion_cronica: boolean;
    medica: Medica;
    inconsciente?: boolean;
  },
  ctx: z.RefinementCtx,
) => {
  if (data.esta_herido && !data.severidad_lesion) {
    ctx.addIssue({
      code: "custom",
      path: ["severidad_lesion"],
      message: "Indica la severidad de la lesión",
    });
  }
  // If the person is unconscious, whoever reports may not know their medical
  // history — so we don't force the conditions list even if the toggle is on.
  if (!data.inconsciente && data.tiene_condicion_cronica && data.medica.condiciones.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["medica", "condiciones"],
      message: "Selecciona al menos una condición",
    });
  }
};

/* -------------------------------------------------------------------------- */
/* Reporter block                                                             */
/* -------------------------------------------------------------------------- */

export const reporterSchema = z
  .object({
    es_voluntario: z.boolean(),
    nombre_voluntario: z.string().optional(),
    telefono_voluntario: telefonoOptional,
    org_voluntario: z.string().optional(),
  })
  .superRefine((r, ctx) => {
    if (r.es_voluntario && !r.nombre_voluntario?.trim()) {
      ctx.addIssue({ code: "custom", path: ["nombre_voluntario"], message: "Indica cómo te pueden contactar" });
    }
  });

/* -------------------------------------------------------------------------- */
/* Primary victim                                                             */
/* -------------------------------------------------------------------------- */

export const victimaSchema = z
  .object({
    // Free-text on purpose: in a disaster, relatives may only know a partial
    // ID or none at all. We don't enforce the V-/E- format here.
    cedula: z.string().trim().optional(),
    primer_nombre: z.string().trim().min(1, "El nombre es obligatorio"),
    primer_apellido: z.string().trim().min(1, "El apellido es obligatorio"),
    telefono: telefonoOptional,
    telefono2: telefonoOptional,
    fecha_nacimiento: pastDateOptional,
    sexo: optionalSelect(SEXO),
    edad: z.number().int().min(0).max(130).optional(),
    foto_url: z.string().optional(),
    sin_contacto_desde: z.string().optional(),
    inconsciente: z.boolean(),
    esta_herido: z.boolean(),
    severidad_lesion: optionalSelect(SEVERIDAD_LESION),
    recibio_atencion: z.boolean(),
    tiene_condicion_cronica: z.boolean(),
    medica: medicaSchema,
  })
  .superRefine(saludRefine);

/* -------------------------------------------------------------------------- */
/* Location                                                                   */
/* -------------------------------------------------------------------------- */

export const ubicacionSchema = z.object({
  estado: z.string().optional(),
  municipio: z.string().optional(),
  parroquia: z.string().optional(),
  sector: z.string().optional(),
  direccion: z.string().trim().min(1, "Indica la última ubicación vista"),
  lat: z.number().optional(),
  lng: z.number().optional(),
  precision_gps: z.number().optional(),
  origen_ubicacion: z.enum(["gps", "geocodificada", "manual"]).optional(),
});

/* -------------------------------------------------------------------------- */
/* Current situation                                                          */
/* -------------------------------------------------------------------------- */

export const situacionSchema = z
  .object({
    atrapado_escombros: z.boolean(),
    donde_esta: optionalSelect(DONDE_ESTA),
    nombre_refugio: z.string().optional(),
    condicion_vivienda: optionalSelect(CONDICION_VIVIENDA),
    pct_dano: z.number().int().min(0).max(100).optional(),
    dias_comida: optionalSelect(DIAS_RESTANTES),
    tiene_ropa: z.boolean(),
    tiene_agua: z.boolean(),
    tiene_electricidad: z.boolean(),
    necesidades: multiSelect(NECESIDADES),
    notas: z.string().optional(),
  })
  .superRefine((s, ctx) => {
    if (s.donde_esta === "refugio" && !s.nombre_refugio?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["nombre_refugio"],
        message: "Indica el nombre o dirección del refugio",
      });
    }
  });

/* -------------------------------------------------------------------------- */
/* Group members                                                              */
/* -------------------------------------------------------------------------- */

export const personaSchema = z
  .object({
    nombre: z.string().trim().min(1, "El nombre es obligatorio"),
    cedula: cedulaOptional,
    fecha_nacimiento: pastDateOptional,
    relacion: requiredSelect(RELACION),
    tiene_discapacidad: z.boolean(),
    esta_herido: z.boolean(),
    severidad_lesion: optionalSelect(SEVERIDAD_LESION),
    recibio_atencion: z.boolean(),
    tiene_condicion_cronica: z.boolean(),
    medica: medicaSchema,
  })
  .superRefine(saludRefine);

export type Persona = z.infer<typeof personaSchema>;

export const grupoSchema = z.object({
  personas: z.array(personaSchema),
});

/* -------------------------------------------------------------------------- */
/* Full registration form                                                     */
/* -------------------------------------------------------------------------- */

export const registroSchema = z.object({
  reporter: reporterSchema,
  victima: victimaSchema,
  ubicacion: ubicacionSchema,
  situacion: situacionSchema,
  grupo: grupoSchema,
});

export type RegistroForm = z.infer<typeof registroSchema>;

/* -------------------------------------------------------------------------- */
/* Default values for react-hook-form                                         */
/* -------------------------------------------------------------------------- */

export const emptyMedica: Medica = {
  condiciones: [],
  requiere_medicacion: false,
  medicamentos: "",
  dias_medicacion: "",
  requiere_equipo: false,
  tipo_equipo: [],
  estado_equipo: "",
  recibe_tratamiento: false,
  lugar_tratamiento: "",
};

export const emptyPersona: Persona = {
  nombre: "",
  cedula: "",
  fecha_nacimiento: "",
  relacion: "",
  tiene_discapacidad: false,
  esta_herido: false,
  severidad_lesion: "",
  recibio_atencion: false,
  tiene_condicion_cronica: false,
  medica: { ...emptyMedica },
};

/* -------------------------------------------------------------------------- */
/* Self-update form (re-uses situacionSchema for field-name compatibility)   */
/* -------------------------------------------------------------------------- */

export const actualizarSchema = z.object({
  telefono: telefonoOptional,
  telefono2: telefonoOptional,
  situacion: situacionSchema,
  grupo: grupoSchema,
});

export type ActualizarData = z.infer<typeof actualizarSchema>;

export const defaultActualizar: ActualizarData = {
  telefono: "",
  telefono2: "",
  situacion: {
    atrapado_escombros: false,
    donde_esta: "",
    nombre_refugio: "",
    condicion_vivienda: "",
    pct_dano: undefined,
    dias_comida: "",
    tiene_ropa: false,
    tiene_agua: false,
    tiene_electricidad: false,
    necesidades: [],
    notas: "",
  },
  grupo: { personas: [] },
};

export const defaultRegistro: RegistroForm = {
  reporter: {
    es_voluntario: false,
    nombre_voluntario: "",
    telefono_voluntario: "",
    org_voluntario: "",
  },
  victima: {
    cedula: "",
    primer_nombre: "",
    primer_apellido: "",
    telefono: "",
    telefono2: "",
    fecha_nacimiento: "",
    sexo: "",
    edad: undefined,
    foto_url: "",
    sin_contacto_desde: "",
    inconsciente: false,
    esta_herido: false,
    severidad_lesion: "",
    recibio_atencion: false,
    tiene_condicion_cronica: false,
    medica: { ...emptyMedica },
  },
  ubicacion: {
    estado: "",
    municipio: "",
    parroquia: "",
    sector: "",
    direccion: "",
    lat: undefined,
    lng: undefined,
    precision_gps: undefined,
    origen_ubicacion: undefined,
  },
  situacion: {
    atrapado_escombros: false,
    donde_esta: "",
    nombre_refugio: "",
    condicion_vivienda: "",
    pct_dano: undefined,
    dias_comida: "",
    tiene_ropa: false,
    tiene_agua: false,
    tiene_electricidad: false,
    necesidades: [],
    notas: "",
  },
  grupo: {
    personas: [],
  },
};

/* -------------------------------------------------------------------------- */
/* Estructuras (reporte público de daño)                                      */
/* lat/lng son opcionales en el tipo pero el superRefine las exige: una        */
/* estructura sin punto en el mapa no sirve. `website` es un honeypot anti-bot */
/* (los humanos lo dejan vacío; el route handler ignora el envío si llega).    */
/* -------------------------------------------------------------------------- */

export const estructuraSchema = z
  .object({
    categoria: requiredSelect(CATEGORIA_ESTRUCTURA, "Selecciona una categoría"),
    titulo: z
      .string()
      .trim()
      .min(3, "Describe brevemente qué pasó")
      .max(120, "Máximo 120 caracteres"),
    descripcion: z.string().trim().max(500, "Máximo 500 caracteres").optional(),
    severidad: z.number().int().min(1).max(3),
    estado_estructura: optionalSelect(ESTADO_ESTRUCTURA),
    estado: z.string().optional(),
    municipio: z.string().optional(),
    zona: z.string().optional(),
    direccion: z.string().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    ubicacion_aproximada: z.boolean(),
    fuente: z.string().trim().max(160).optional(),
    foto_url: z.string().url().max(500).optional(), // URL pública en Supabase Storage
    website: z.string().max(200).optional(), // honeypot
  })
  .superRefine((e, ctx) => {
    if (typeof e.lat !== "number" || typeof e.lng !== "number") {
      ctx.addIssue({
        code: "custom",
        path: ["lat"],
        message: "Marca el lugar del daño en el mapa",
      });
    }
  });

export type EstructuraForm = z.infer<typeof estructuraSchema>;

/* -------------------------------------------------------------------------- */
/* Simplified damnificado registration (new one-person-per-record flow)       */
/* -------------------------------------------------------------------------- */

export const damnificadoSchema = z
  .object({
    nombre_completo: z.string().trim().min(2, "El nombre es obligatorio"),
    cedula: z.string().trim().optional(),
    telefono: telefonoOptional,
    fecha_nacimiento: pastDateOptional,
    sexo: optionalSelect(SEXO),

    // Location
    estado: z.string().optional(),
    municipio: z.string().optional(),
    parroquia: z.string().optional(),
    sector: z.string().optional(),
    direccion: z.string().trim().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
    precision_gps: z.number().optional(),
    origen_ubicacion: z.enum(["gps", "geocodificada", "manual"]).optional(),

    // Situation (required)
    donde_esta: requiredSelect(DONDE_ESTA, "Indica dónde se encuentra la persona"),
    nombre_refugio: z.string().optional(),

    // Health (optional, expandable)
    atrapado_escombros: z.boolean(),
    esta_herido: z.boolean(),
    severidad_lesion: optionalSelect(SEVERIDAD_LESION),
    recibio_atencion: z.boolean(),
    condiciones_medicas: multiSelect(CONDICIONES_MEDICAS),

    // Secondary details (optional)
    condicion_vivienda: optionalSelect(CONDICION_VIVIENDA),
    pct_dano: z.number().int().min(0).max(100).optional(),
    dias_comida: optionalSelect(DIAS_RESTANTES),
    tiene_agua: z.boolean(),
    tiene_electricidad: z.boolean(),
    tiene_ropa: z.boolean(),
    necesidades: multiSelect(NECESIDADES),
    notas: z.string().optional(),

    // Reporter (optional)
    es_voluntario: z.boolean(),
    nombre_voluntario: z.string().optional(),
    telefono_voluntario: telefonoOptional,
    org_voluntario: z.string().optional(),

    // Bot API linkage (set when coming from bot search result)
    fuente: z.enum(["manual", "bot_api"]),
    fuente_externa_id: z.string().optional(),
    fuente_externa_info: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((d, ctx) => {
    if (d.donde_esta === "refugio" && !d.nombre_refugio?.trim()) {
      ctx.addIssue({ code: "custom", path: ["nombre_refugio"], message: "Indica el nombre o dirección del refugio" });
    }
    if (d.esta_herido && !d.severidad_lesion) {
      ctx.addIssue({ code: "custom", path: ["severidad_lesion"], message: "Indica la severidad de la lesión" });
    }
    if (d.es_voluntario && !d.nombre_voluntario?.trim()) {
      ctx.addIssue({ code: "custom", path: ["nombre_voluntario"], message: "Indica cómo te pueden contactar" });
    }
  });

export type DamnificadoForm = z.infer<typeof damnificadoSchema>;

export const defaultDamnificado: DamnificadoForm = {
  nombre_completo: "",
  cedula: "",
  telefono: "",
  fecha_nacimiento: "",
  sexo: "",
  estado: "",
  municipio: "",
  parroquia: "",
  sector: "",
  direccion: "",
  lat: undefined,
  lng: undefined,
  precision_gps: undefined,
  origen_ubicacion: undefined,
  donde_esta: "",
  nombre_refugio: "",
  atrapado_escombros: false,
  esta_herido: false,
  severidad_lesion: "",
  recibio_atencion: false,
  condiciones_medicas: [],
  condicion_vivienda: "",
  pct_dano: undefined,
  dias_comida: "",
  tiene_agua: false,
  tiene_electricidad: false,
  tiene_ropa: false,
  necesidades: [],
  notas: "",
  es_voluntario: false,
  nombre_voluntario: "",
  telefono_voluntario: "",
  org_voluntario: "",
  fuente: "manual",
  fuente_externa_id: undefined,
  fuente_externa_info: undefined,
};

export const defaultEstructura: EstructuraForm = {
  categoria: "",
  titulo: "",
  descripcion: "",
  severidad: 2,
  estado_estructura: "",
  estado: "",
  municipio: "",
  zona: "",
  direccion: "",
  lat: undefined,
  lng: undefined,
  ubicacion_aproximada: false,
  fuente: "",
  website: "",
};
