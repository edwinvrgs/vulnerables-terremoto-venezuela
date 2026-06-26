import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";

const commentSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(200),
  contacto: z.string().trim().max(200).optional().or(z.literal("")),
  comentario: z.string().trim().min(1, "El comentario es obligatorio").max(5000),
});

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 422 },
    );
  }

  const supabase = createPublicClient();

  const { error } = await supabase.from("comentarios_casos").insert({
    damnificado_id: id,
    caso_id: null,
    nombre: parsed.data.nombre,
    contacto: parsed.data.contacto || null,
    comentario: parsed.data.comentario,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
