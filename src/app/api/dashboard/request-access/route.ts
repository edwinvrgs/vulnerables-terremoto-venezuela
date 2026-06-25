import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";

const solicitudSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio"),
  organizacion: z.string().trim().optional(),
  email: z.string().trim().email("Email inválido"),
  telefono: z.string().trim().optional(),
  mensaje: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const parsed = solicitudSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos inválidos" }, { status: 422 });
  }

  const supabase = createPublicClient();
  const { error } = await supabase.from("solicitudes_coordinador").insert({
    nombre: parsed.data.nombre,
    organizacion: parsed.data.organizacion || null,
    email: parsed.data.email.toLowerCase(),
    telefono: parsed.data.telefono || null,
    mensaje: parsed.data.mensaje || null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
