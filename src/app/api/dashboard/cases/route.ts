import { NextResponse } from "next/server";
import type {
  DamnificadoDashboard,
  HistorialEstadoDashboard,
  ComentarioCaso,
} from "@/lib/dashboard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const DAM_COLUMNS = `
  id, numero_caso, nombre_completo, cedula, telefono,
  fecha_nacimiento, sexo, estado, municipio, parroquia, sector, direccion, lat, lng,
  precision_gps, origen_ubicacion, donde_esta, nombre_refugio, condicion_vivienda,
  pct_dano, dias_comida, tiene_ropa, tiene_agua, tiene_electricidad, necesidades,
  notas, esta_herido, atrapado_escombros, severidad_lesion, recibio_atencion,
  condiciones_medicas, es_voluntario, nombre_voluntario, telefono_voluntario, org_voluntario,
  estado_caso, prioridad, coordinador_id, notas_internas, fuente,
  created_at, updated_at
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

  const { data: rawRows, error: rowsError } = await supabase
    .from("damnificados")
    .select(DAM_COLUMNS)
    .order("atrapado_escombros", { ascending: false })
    .order("prioridad", { ascending: false })
    .order("created_at", { ascending: false });

  if (rowsError) {
    return NextResponse.json({ error: rowsError.message }, { status: 500 });
  }

  const rows = (rawRows ?? []) as Omit<DamnificadoDashboard, "historial" | "comentarios">[];
  const ids = rows.map((r) => r.id);
  if (ids.length === 0) return NextResponse.json({ casos: [] });

  const [
    { data: historial, error: historialError },
    { data: comentarios, error: comentariosError },
  ] = await Promise.all([
    supabase
      .from("historial_estado")
      .select("id, damnificado_id, estado, nota, coordinador_id, created_at")
      .in("damnificado_id", ids)
      .order("created_at", { ascending: false }),
    supabase
      .from("comentarios_casos")
      .select("id, damnificado_id, nombre, contacto, comentario, created_at")
      .in("damnificado_id", ids)
      .order("created_at", { ascending: false }),
  ]);

  if (historialError) return NextResponse.json({ error: historialError.message }, { status: 500 });
  if (comentariosError) return NextResponse.json({ error: comentariosError.message }, { status: 500 });

  const historialRows = (historial ?? []) as HistorialEstadoDashboard[];
  const comentariosRows = (comentarios ?? []) as ComentarioCaso[];

  return NextResponse.json({
    casos: rows.map((row) => ({
      ...normalizarNumericos(row),
      historial: historialRows.filter((h) => h.damnificado_id === row.id),
      comentarios: comentariosRows.filter((c) => c.damnificado_id === row.id),
    })),
  });
}

function normalizarNumericos<T extends { lat: unknown; lng: unknown; precision_gps: unknown }>(
  row: T,
): Omit<T, "lat" | "lng" | "precision_gps"> & {
  lat: number | null;
  lng: number | null;
  precision_gps: number | null;
} {
  return {
    ...row,
    lat: toNumberOrNull(row.lat),
    lng: toNumberOrNull(row.lng),
    precision_gps: toNumberOrNull(row.precision_gps),
  };
}

function toNumberOrNull(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim()) return Number(value);
  return null;
}
