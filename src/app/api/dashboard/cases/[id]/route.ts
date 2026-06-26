import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const updateSchema = z.object({
  estado_caso: z
    .enum(["pendiente", "asignado", "en_camino", "atendido", "cerrado", "duplicado"])
    .optional(),
  asignarme: z.boolean().optional(),
  nota: z.string().trim().max(2000).optional(),
});

export async function PATCH(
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

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 422 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: aprobado } = await supabase.rpc("es_coordinador_aprobado");
  if (aprobado !== true) {
    return NextResponse.json({ error: "Acceso pendiente de aprobación" }, { status: 403 });
  }

  const { data: actual, error: actualError } = await supabase
    .from("damnificados")
    .select("id, estado_caso, notas_internas")
    .eq("id", id)
    .single();

  if (actualError || !actual) {
    return NextResponse.json(
      { error: actualError?.message ?? "Registro no encontrado" },
      { status: 404 },
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.estado_caso) updates.estado_caso = parsed.data.estado_caso;
  if (parsed.data.asignarme) updates.coordinador_id = user.id;

  let estadoParaHistorial = parsed.data.estado_caso;
  if (parsed.data.nota) {
    estadoParaHistorial = estadoParaHistorial ?? actual?.estado_caso;
    const timestamp = new Date().toLocaleString("es-VE", {
      dateStyle: "short",
      timeStyle: "short",
    });
    const linea = `[${timestamp}] ${parsed.data.nota}`;
    updates.notas_internas = [actual?.notas_internas, linea].filter(Boolean).join("\n");
  }

  if (Object.keys(updates).length > 0) {
    const { error } = await supabase.from("damnificados").update(updates).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (parsed.data.estado_caso || parsed.data.nota) {
    const { error } = await supabase.from("historial_estado").insert({
      damnificado_id: id,
      caso_id: null,
      estado: estadoParaHistorial ?? "pendiente",
      nota: parsed.data.nota || null,
      coordinador_id: user.id,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
