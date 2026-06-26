import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { normalizeCedula } from "@/lib/schemas";
import { turnstileEnabled, verifyTurnstile } from "@/lib/turnstile";

const ALLOWED_KEYS = [
  "telefono", "atrapado_escombros", "donde_esta", "nombre_refugio",
  "condicion_vivienda", "pct_dano", "dias_comida", "tiene_ropa",
  "tiene_agua", "tiene_electricidad", "necesidades", "notas",
] as const;

/** GET — fetch a damnificado by UUID for self-update flow (from search results). */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Parámetro id requerido" }, { status: 400 });

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("obtener_damnificado_publico", { p_id: id });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });

  return NextResponse.json({ caso: data });
}

/** POST — verify ownership via cedula+numero_caso and return current fields (legacy casos flow). */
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

/** PATCH — apply whitelisted situation-field updates. Accepts id (damnificados) or cedula+numeroCaso (legacy casos). */
export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const { id, cedula, numeroCaso, updates, turnstileToken } = (body ?? {}) as Record<string, unknown>;

  if (turnstileEnabled) {
    if (typeof turnstileToken !== "string" || !turnstileToken) {
      return NextResponse.json({ error: "Verificación requerida" }, { status: 400 });
    }
    const ip =
      req.headers.get("cf-connecting-ip") ??
      req.headers.get("x-forwarded-for") ??
      "";
    const valid = await verifyTurnstile(turnstileToken, ip);
    if (!valid) {
      return NextResponse.json(
        { error: "Verificación fallida. Por favor intenta de nuevo." },
        { status: 400 },
      );
    }
  }

  if (typeof id === "string" && id) {
    // New path: update damnificados by UUID
    const safe: Record<string, unknown> = {};
    if (updates && typeof updates === "object") {
      for (const k of ALLOWED_KEYS) {
        if (k in (updates as Record<string, unknown>)) {
          safe[k] = (updates as Record<string, unknown>)[k];
        }
      }
    }

    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("actualizar_damnificado_publico", {
      p_id: id,
      p_updates: safe,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const result = data as { ok: boolean; error?: string } | null;
    if (!result?.ok) {
      return NextResponse.json({ error: result?.error ?? "No se pudo actualizar" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  }

  // Legacy path: update casos by cedula+numeroCaso
  if (typeof cedula !== "string" || typeof numeroCaso !== "string" || !cedula || !numeroCaso) {
    return NextResponse.json({ error: "Se requiere id o cédula+número de caso" }, { status: 400 });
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
