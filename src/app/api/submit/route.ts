import { NextRequest, NextResponse } from "next/server";
import { registroSchema } from "@/lib/schemas";
import { prepararEnvio } from "@/lib/submit";
import { createPublicClient } from "@/lib/supabase/public";

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const body = new URLSearchParams({
    secret: process.env.TURNSTILE_SECRET_KEY ?? "",
    response: token,
  });
  if (ip) body.set("remoteip", ip);

  const resp = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body },
  );
  const data = (await resp.json()) as { success: boolean };
  return data.success;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const { form, turnstileToken } = body as Record<string, unknown>;

  // Verify CAPTCHA (skipped in dev when secret key is not configured)
  if (process.env.TURNSTILE_SECRET_KEY) {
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

  // Re-validate form data server-side
  const parsed = registroSchema.safeParse(form);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del formulario inválidos" }, { status: 422 });
  }

  const prep = prepararEnvio(parsed.data);
  const supabase = createPublicClient();

  const { error: e1 } = await supabase.from("casos").insert(prep.caso);
  if (e1) return NextResponse.json({ error: e1.message }, { status: 500 });

  if (prep.personas.length) {
    const { error: e2 } = await supabase.from("personas_grupo").insert(prep.personas);
    if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });
  }

  if (prep.condiciones.length) {
    const { error: e3 } = await supabase.from("condiciones_medicas").insert(prep.condiciones);
    if (e3) return NextResponse.json({ error: e3.message }, { status: 500 });
  }

  return NextResponse.json({ numeroCaso: prep.numeroCaso });
}
