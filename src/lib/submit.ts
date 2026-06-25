import { createClient } from "@/lib/supabase/client";
import { generarNumeroCaso } from "@/lib/case-number";
import { grupoEtario } from "@/lib/age";
import { normalizeCedula } from "@/lib/schemas";
import type { Medica, RegistroForm } from "@/lib/schemas";

/**
 * Submission pipeline.
 *
 * RLS lets the anon role INSERT but never SELECT `casos`, so we cannot read the
 * generated id back via `.insert().select()`. Instead we generate all primary
 * keys client-side (crypto.randomUUID) and pass them in, so child rows
 * (personas_grupo, condiciones_medicas) can reference them without a round-trip.
 */

const PENDING_KEY = "pending_submissions_v1";

const orNull = (v: unknown) =>
  v === "" || v === undefined || v === null ? null : v;

type Row = Record<string, unknown>;

export type EnvioPreparado = {
  numeroCaso: string;
  caso: Row;
  personas: Row[];
  condiciones: Row[];
};

function medicaRow(m: Medica, owner: { caso_id?: string; persona_grupo_id?: string }): Row {
  return {
    caso_id: owner.caso_id ?? null,
    persona_grupo_id: owner.persona_grupo_id ?? null,
    condiciones: m.condiciones,
    requiere_medicacion: m.requiere_medicacion,
    medicamentos: orNull(m.medicamentos),
    dias_medicacion: orNull(m.dias_medicacion),
    requiere_equipo: m.requiere_equipo,
    tipo_equipo: m.tipo_equipo,
    estado_equipo: orNull(m.estado_equipo),
    recibe_tratamiento: m.recibe_tratamiento,
    lugar_tratamiento: orNull(m.lugar_tratamiento),
  };
}

function calcularCuentasGrupo(personas: RegistroForm["grupo"]["personas"]) {
  let num_ninos = 0, num_adultos = 0, num_ancianos = 0, num_discapacidad = 0;
  for (const p of personas) {
    const etario = grupoEtario(p.fecha_nacimiento);
    if (etario === "nino") num_ninos++;
    else if (etario === "anciano") num_ancianos++;
    else num_adultos++; // null (no birth date) → counted as adult
    if (p.tiene_discapacidad) num_discapacidad++;
  }
  return { num_ninos, num_adultos, num_ancianos, num_discapacidad };
}

/** Map validated form data into the exact rows to insert. */
export function prepararEnvio(form: RegistroForm): EnvioPreparado {
  const casoId = crypto.randomUUID();
  const numeroCaso = generarNumeroCaso();
  const { reporter, victima, ubicacion, situacion, grupo } = form;

  const caso: Row = {
    id: casoId,
    numero_caso: numeroCaso,
    // Stored as typed (no V-/E- normalization): a partial or non-standard ID
    // is still useful for identifying the person.
    cedula: orNull(victima.cedula?.trim()),
    primer_nombre: victima.primer_nombre,
    primer_apellido: victima.primer_apellido,
    telefono: orNull(victima.telefono),
    telefono2: orNull(victima.telefono2),
    fecha_nacimiento: orNull(victima.fecha_nacimiento),
    sexo: orNull(victima.sexo),
    edad: victima.edad ?? null,
    foto_url: orNull(victima.foto_url),
    sin_contacto_desde: orNull(victima.sin_contacto_desde),

    estado: orNull(ubicacion.estado),
    municipio: orNull(ubicacion.municipio),
    parroquia: orNull(ubicacion.parroquia),
    sector: orNull(ubicacion.sector),
    direccion: orNull(ubicacion.direccion),
    lat: ubicacion.lat ?? null,
    lng: ubicacion.lng ?? null,
    precision_gps: ubicacion.precision_gps ?? null,
    origen_ubicacion: orNull(ubicacion.origen_ubicacion),

    atrapado_escombros: situacion.atrapado_escombros,

    donde_esta: orNull(situacion.donde_esta),
    nombre_refugio: orNull(situacion.nombre_refugio),
    condicion_vivienda: orNull(situacion.condicion_vivienda),
    pct_dano: situacion.pct_dano ?? null,
    dias_comida: orNull(situacion.dias_comida),
    tiene_ropa: situacion.tiene_ropa,
    tiene_agua: situacion.tiene_agua,
    tiene_electricidad: situacion.tiene_electricidad,
    necesidades: situacion.necesidades,
    notas: orNull(situacion.notas),

    inconsciente: victima.inconsciente,
    esta_herido: victima.esta_herido,
    severidad_lesion: victima.esta_herido ? orNull(victima.severidad_lesion) : null,
    recibio_atencion: victima.esta_herido ? victima.recibio_atencion : null,

    ...calcularCuentasGrupo(grupo.personas),

    es_voluntario: reporter.es_voluntario,
    nombre_voluntario: reporter.es_voluntario ? orNull(reporter.nombre_voluntario) : null,
    telefono_voluntario: reporter.es_voluntario ? orNull(reporter.telefono_voluntario) : null,
    org_voluntario: reporter.es_voluntario ? orNull(reporter.org_voluntario) : null,
  };

  const personas: Row[] = [];
  const condiciones: Row[] = [];

  if (victima.tiene_condicion_cronica) {
    condiciones.push(medicaRow(victima.medica, { caso_id: casoId }));
  }

  for (const p of grupo.personas) {
    const personaId = crypto.randomUUID();
    personas.push({
      id: personaId,
      caso_id: casoId,
      nombre: p.nombre,
      cedula: orNull(p.cedula ? normalizeCedula(p.cedula) : p.cedula),
      fecha_nacimiento: orNull(p.fecha_nacimiento),
      relacion: orNull(p.relacion),
      tiene_discapacidad: p.tiene_discapacidad,
      esta_herido: p.esta_herido,
      severidad_lesion: p.esta_herido ? orNull(p.severidad_lesion) : null,
      recibio_atencion: p.esta_herido ? p.recibio_atencion : null,
    });
    if (p.tiene_condicion_cronica) {
      condiciones.push(medicaRow(p.medica, { persona_grupo_id: personaId }));
    }
  }

  return { numeroCaso, caso, personas, condiciones };
}

/** Perform the actual inserts. Throws on any database error. */
async function insertar(prep: EnvioPreparado): Promise<void> {
  const supabase = createClient();

  const { error: e1 } = await supabase.from("casos").insert(prep.caso);
  if (e1) throw new Error(e1.message);

  if (prep.personas.length) {
    const { error: e2 } = await supabase
      .from("personas_grupo")
      .insert(prep.personas);
    if (e2) throw new Error(e2.message);
  }

  if (prep.condiciones.length) {
    const { error: e3 } = await supabase
      .from("condiciones_medicas")
      .insert(prep.condiciones);
    if (e3) throw new Error(e3.message);
  }
}

/* ----------------------------- offline queue ------------------------------ */

function readQueue(): EnvioPreparado[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function writeQueue(items: EnvioPreparado[]): void {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

function enqueue(prep: EnvioPreparado): void {
  writeQueue([...readQueue(), prep]);
}

export function pendingCount(): number {
  return readQueue().length;
}

export type ResultadoEnvio = {
  numeroCaso: string;
  offline: boolean;
};

/**
 * Submit a validated report. When online, goes through /api/submit which
 * verifies the Turnstile CAPTCHA server-side before inserting. If the device is
 * offline (or the network fails), the prepared rows are queued in localStorage
 * and flushed directly when connectivity returns.
 */
export async function enviarReporte(
  form: RegistroForm,
  turnstileToken?: string,
): Promise<ResultadoEnvio> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    const prep = prepararEnvio(form);
    enqueue(prep);
    return { numeroCaso: prep.numeroCaso, offline: true };
  }

  try {
    const resp = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ form, turnstileToken: turnstileToken ?? "" }),
    });
    if (!resp.ok) {
      const data = (await resp.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Error al enviar el reporte");
    }
    const { numeroCaso } = (await resp.json()) as { numeroCaso: string };
    return { numeroCaso, offline: false };
  } catch (err) {
    // Network/transient failure — queue it so nothing is lost.
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      const prep = prepararEnvio(form);
      enqueue(prep);
      return { numeroCaso: prep.numeroCaso, offline: true };
    }
    throw err instanceof Error ? err : new Error("Error al enviar el reporte");
  }
}

/** Try to send everything queued while offline. Returns how many succeeded. */
export async function flushPendingSubmissions(): Promise<number> {
  const queue = readQueue();
  if (queue.length === 0) return 0;

  const remaining: EnvioPreparado[] = [];
  let enviados = 0;
  for (const prep of queue) {
    try {
      await insertar(prep);
      enviados++;
    } catch {
      remaining.push(prep); // keep for the next attempt
    }
  }
  writeQueue(remaining);
  return enviados;
}

/** Soft duplicate check by cédula (SECURITY DEFINER RPC; returns boolean). */
export async function existeCedula(cedula: string): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("existe_cedula", {
      p_cedula: cedula,
    });
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}
