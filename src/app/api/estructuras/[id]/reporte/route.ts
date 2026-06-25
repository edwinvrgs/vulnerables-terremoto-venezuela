import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { hashIp, hashPhone } from "@/lib/hash";

export const dynamic = "force-dynamic";

/**
 * POST { telefono, motivo?, website? } — flag a structure as abuse/incorrect.
 *
 * The phone is hashed server-side and never stored raw; its hash is a
 * one-flag-per-person "mini-usuario" key (anti-bot) enforced in the RPC.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const { telefono, motivo, website } = (body ?? {}) as Record<string, unknown>;

  // Honeypot — silently accept without recording anything.
  if (typeof website === "string" && website) {
    return NextResponse.json({ ok: true });
  }

  const telHash = hashPhone(typeof telefono === "string" ? telefono : "");
  if (!telHash) {
    return NextResponse.json(
      { error: "Ingresa un teléfono válido para reportar." },
      { status: 400 },
    );
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("reportar_abuso_estructura", {
    p_estructura_id: id,
    p_ip_hash: hashIp(req),
    p_telefono_hash: telHash,
    p_motivo: typeof motivo === "string" ? motivo : null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const result = data as { ok: boolean; error?: string } | null;
  if (!result?.ok) {
    return NextResponse.json(
      { error: result?.error ?? "No se pudo reportar" },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true });
}
