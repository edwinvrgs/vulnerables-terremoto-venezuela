import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { hashIp } from "@/lib/hash";

export const dynamic = "force-dynamic";

// Nota de seguridad: el voto es idempotente por diseño — la tabla
// estructuras_votos tiene UNIQUE(estructura_id, ip_hash), así que repetir la
// petición solo hace UPSERT del mismo voto (no infla el conteo). Por eso no hay
// rate-limit adicional aquí. El ip_hash se calcula en el servidor desde la IP,
// no lo envía el cliente. (Riesgo residual: como la RPC es ejecutable por anon,
// alguien con la anon key podría llamarla con ip_hash arbitrarios; mitigarlo
// requeriría mover el voto a un endpoint con service-role — fuera de alcance.)
/** POST { valor: 1 | -1 } — community up/down vote (auto-moderation). */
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

  const valor = (body as { valor?: unknown })?.valor;
  if (valor !== 1 && valor !== -1) {
    return NextResponse.json({ error: "Voto inválido" }, { status: 400 });
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("votar_estructura", {
    p_estructura_id: id,
    p_ip_hash: hashIp(req),
    p_valor: valor,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const result = data as
    | { ok: boolean; error?: string; up_votos?: number; down_votos?: number; nivel_confianza?: string }
    | null;
  if (!result?.ok) {
    return NextResponse.json(
      { error: result?.error ?? "No se pudo registrar el voto" },
      { status: 400 },
    );
  }

  return NextResponse.json({
    up_votos: result.up_votos,
    down_votos: result.down_votos,
    nivel_confianza: result.nivel_confianza,
  });
}
