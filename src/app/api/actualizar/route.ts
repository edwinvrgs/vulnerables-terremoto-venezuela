import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { normalizeCedula } from "@/lib/schemas";

/** POST — verify ownership and return current case fields. */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const { cedula, numeroCaso } = (body ?? {}) as Record<string, unknown>;

  if (typeof cedula !== "string" || typeof numeroCaso !== "string" || !cedula || !numeroCaso) {
    return NextResponse.json({ error: "Cédula y número de caso son obligatorios" }, { status: 400 });
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("obtener_caso_propio", {
    p_cedula: normalizeCedula(cedula),
    p_numero_caso: numeroCaso,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Caso no encontrado. Verifica tu cédula y número de caso." }, { status: 404 });

  return NextResponse.json({ caso: data });
}

/** PATCH — apply whitelisted situation-field updates to the victim's own case. */
export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const { cedula, numeroCaso, updates } = (body ?? {}) as Record<string, unknown>;

  if (typeof cedula !== "string" || typeof numeroCaso !== "string" || !cedula || !numeroCaso) {
    return NextResponse.json({ error: "Cédula y número de caso son obligatorios" }, { status: 400 });
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("actualizar_caso", {
    p_cedula: normalizeCedula(cedula),
    p_numero_caso: numeroCaso,
    p_updates: updates ?? {},
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const result = data as { ok: boolean; error?: string } | null;
  if (!result?.ok) {
    return NextResponse.json({ error: result?.error ?? "No se pudo actualizar" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
