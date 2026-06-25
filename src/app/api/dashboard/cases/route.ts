import { NextResponse } from "next/server";
import type {
  CasoDashboard,
  ComentarioCaso,
  CondicionMedicaDashboard,
  HistorialEstadoDashboard,
  PersonaGrupoDashboard,
} from "@/lib/dashboard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CASE_COLUMNS = `
  id, numero_caso, cedula, primer_nombre, primer_apellido, telefono, telefono2,
  fecha_nacimiento, sexo, estado, municipio, parroquia, sector, direccion, lat, lng,
  precision_gps, origen_ubicacion, donde_esta, nombre_refugio, condicion_vivienda,
  pct_dano, dias_comida, tiene_ropa, tiene_agua, tiene_electricidad, necesidades,
  notas, esta_herido, atrapado_escombros, severidad_lesion, recibio_atencion,
  num_ninos, num_adultos, num_ancianos, num_discapacidad, es_voluntario,
  nombre_voluntario, telefono_voluntario, org_voluntario, estado_caso, prioridad,
  coordinador_id, notas_internas, created_at, updated_at
`;

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: aprobado, error: approvalError } = await supabase.rpc("es_coordinador_aprobado");
  if (approvalError || aprobado !== true) {
    return NextResponse.json({ error: "Acceso pendiente de aprobación" }, { status: 403 });
  }

  const { data: casosRaw, error: casosError } = await supabase
    .from("casos")
    .select(CASE_COLUMNS)
    .order("atrapado_escombros", { ascending: false })
    .order("prioridad", { ascending: false })
    .order("created_at", { ascending: false });

  if (casosError) {
    return NextResponse.json({ error: casosError.message }, { status: 500 });
  }

  const casos = (casosRaw ?? []) as Omit<CasoDashboard, "personas" | "condiciones" | "historial">[];
  const ids = casos.map((c) => c.id);
  if (ids.length === 0) return NextResponse.json({ casos: [] });

  const [
    { data: personas, error: personasError },
    { data: historial, error: historialError },
    { data: comentarios, error: comentariosError },
  ] = await Promise.all([
    supabase.from("personas_grupo").select("*").in("caso_id", ids),
    supabase.from("historial_estado").select("*").in("caso_id", ids).order("created_at", { ascending: false }),
    supabase.from("comentarios_casos").select("*").in("caso_id", ids).order("created_at", { ascending: false }),
  ]);

  if (personasError) {
    return NextResponse.json({ error: personasError.message }, { status: 500 });
  }
  if (historialError) {
    return NextResponse.json({ error: historialError.message }, { status: 500 });
  }
  if (comentariosError) {
    return NextResponse.json({ error: comentariosError.message }, { status: 500 });
  }

  const personasRows = (personas ?? []) as PersonaGrupoDashboard[];
  const personaIds = personasRows.map((p) => p.id);
  const [
    { data: condicionesCaso, error: condicionesCasoError },
    { data: condicionesPersonas, error: condicionesPersonasError },
  ] = await Promise.all([
    supabase.from("condiciones_medicas").select("*").in("caso_id", ids),
    personaIds.length > 0
      ? supabase.from("condiciones_medicas").select("*").in("persona_grupo_id", personaIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (condicionesCasoError) {
    return NextResponse.json({ error: condicionesCasoError.message }, { status: 500 });
  }
  if (condicionesPersonasError) {
    return NextResponse.json({ error: condicionesPersonasError.message }, { status: 500 });
  }

  const condicionesRows = [
    ...((condicionesCaso ?? []) as CondicionMedicaDashboard[]),
    ...((condicionesPersonas ?? []) as CondicionMedicaDashboard[]),
  ];
  const historialRows = (historial ?? []) as HistorialEstadoDashboard[];
  const comentariosRows = (comentarios ?? []) as ComentarioCaso[];

  return NextResponse.json({
    casos: casos.map((caso) => ({
      ...normalizarNumericos(caso),
      personas: personasRows.filter((p) => p.caso_id === caso.id),
      condiciones: condicionesRows.filter(
        (c) =>
          c.caso_id === caso.id ||
          personasRows.some((p) => p.caso_id === caso.id && p.id === c.persona_grupo_id),
      ),
      historial: historialRows.filter((h) => h.caso_id === caso.id),
      comentarios: comentariosRows.filter((c) => c.caso_id === caso.id),
    })),
  });
}

function normalizarNumericos<T extends { lat: unknown; lng: unknown; precision_gps: unknown }>(
  caso: T,
): Omit<T, "lat" | "lng" | "precision_gps"> & {
  lat: number | null;
  lng: number | null;
  precision_gps: number | null;
} {
  return {
    ...caso,
    lat: toNumberOrNull(caso.lat),
    lng: toNumberOrNull(caso.lng),
    precision_gps: toNumberOrNull(caso.precision_gps),
  };
}

function toNumberOrNull(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim()) return Number(value);
  return null;
}
