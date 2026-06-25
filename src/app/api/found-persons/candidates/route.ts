import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { extractFoundPerson } from "@/lib/found-persons/extract-person";
import { isHttpUrl, requireSameOrigin } from "@/lib/security/request";
import { createClient } from "@/lib/supabase/server";

const CandidateSchema = z.object({
  plataforma: z.enum(["google", "x", "instagram", "facebook", "tiktok", "web", "github_ocr", "manual"]).default("manual"),
  url: z.string().url().refine(isHttpUrl, "Only http(s) URLs are allowed"),
  titulo: z.string().max(300).optional(),
  texto: z.string().max(5000).optional(),
  nombre_detectado: z.string().max(200).optional(),
  ubicacion_detectada: z.string().max(300).optional(),
});

function canonicalUrl(value: string) {
  const url = new URL(value);
  url.hash = "";
  url.searchParams.sort();
  return url.toString();
}

function hashSource(url: string) {
  return createHash("sha256").update(canonicalUrl(url)).digest("hex");
}

async function requireCoordinator() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const { data: isCoordinator, error: roleError } = await supabase.rpc("is_coordinator", {
    user_id: user.id,
  });

  if (roleError || !isCoordinator) {
    return { supabase, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { supabase, response: null };
}

export async function GET() {
  const { supabase, response } = await requireCoordinator();
  if (response) return response;

  const { data, error } = await supabase
    .from("candidatos_persona_encontrada")
    .select("id,plataforma,url,titulo,texto,nombre_detectado,ubicacion_detectada,score_confianza,estado_revision,expires_at,created_at")
    .eq("estado_revision", "pendiente")
    .gt("expires_at", new Date().toISOString())
    .order("score_confianza", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ candidates: data ?? [] });
}

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const { supabase, response } = await requireCoordinator();
  if (response) return response;

  const parsed = CandidateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid candidate payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const url = canonicalUrl(body.url);
  const text = [body.titulo, body.texto].filter(Boolean).join(". ");
  const extracted = extractFoundPerson(text);

  const { data, error } = await supabase
    .from("candidatos_persona_encontrada")
    .insert({
      ...body,
      url,
      nombre_detectado: body.nombre_detectado ?? extracted.nombre_detectado,
      ubicacion_detectada: body.ubicacion_detectada ?? extracted.ubicacion_detectada,
      score_confianza: extracted.score_confianza,
      hash_fuente: hashSource(url),
      raw: { source: "manual" },
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ candidate: data }, { status: 201 });
}
