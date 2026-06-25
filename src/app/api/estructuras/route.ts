import { NextRequest, NextResponse } from "next/server";
import { estructuraSchema } from "@/lib/schemas";
import { createPublicClient } from "@/lib/supabase/public";
import { getClientIp } from "@/lib/hash";
import { turnstileEnabled, verifyTurnstile } from "@/lib/turnstile";
import type { Estructura } from "@/lib/estructuras";

// DB reads aren't cached by default in Next 16; the structures map needs fresh
// data anyway, so render dynamically.
export const dynamic = "force-dynamic";

const PUBLIC_COLUMNS =
  "id,categoria,titulo,descripcion,severidad,estado_estructura,estado,municipio,zona,direccion,lat,lng,ubicacion_aproximada,fuente,up_votos,down_votos,nivel_confianza,foto_url,created_at,updated_at";

/** GET — list visible structures (RLS already hides deleted / auto-hidden). */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const categoria = searchParams.get("categoria");
  const severidadMin = Number(searchParams.get("severidadMin"));

  const supabase = createPublicClient();
  let query = supabase
    .from("estructuras")
    .select(PUBLIC_COLUMNS)
    .order("severidad", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1000);

  if (categoria) query = query.eq("categoria", categoria);
  if (Number.isFinite(severidadMin) && severidadMin > 0) {
    query = query.gte("severidad", severidadMin);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ estructuras: (data ?? []) as Estructura[] });
}

/** POST — create a structure report (anon, Turnstile-verified). */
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

  if (turnstileEnabled) {
    if (typeof turnstileToken !== "string" || !turnstileToken) {
      return NextResponse.json({ error: "Verificación requerida" }, { status: 400 });
    }
    const ok = await verifyTurnstile(turnstileToken, getClientIp(req));
    if (!ok) {
      return NextResponse.json(
        { error: "Verificación fallida. Por favor intenta de nuevo." },
        { status: 400 },
      );
    }
  }

  const parsed = estructuraSchema.safeParse(form);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del reporte inválidos" }, { status: 422 });
  }

  // Honeypot: a bot fills `website`. Pretend success without inserting anything.
  const { website, ...data } = parsed.data;
  if (website) return NextResponse.json({ id: "ok" }, { status: 201 });

  const orNull = (v: unknown) => (v === "" || v === undefined ? null : v);
  const id = crypto.randomUUID();

  // La foto solo se acepta si es una URL pública de NUESTRO bucket (evita
  // inyectar URLs externas / abuso). El cliente la sube antes y manda la URL.
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const fotoOk =
    typeof data.foto_url === "string" &&
    data.foto_url.startsWith(`${baseUrl}/storage/v1/object/public/estructuras-fotos/`);

  const row = {
    id,
    categoria: data.categoria,
    titulo: data.titulo,
    descripcion: orNull(data.descripcion),
    severidad: data.severidad,
    estado_estructura: orNull(data.estado_estructura),
    estado: orNull(data.estado),
    municipio: orNull(data.municipio),
    zona: orNull(data.zona),
    direccion: orNull(data.direccion),
    lat: data.lat ?? null,
    lng: data.lng ?? null,
    ubicacion_aproximada: data.ubicacion_aproximada,
    fuente: orNull(data.fuente),
    foto_url: fotoOk ? data.foto_url : null,
  };

  const supabase = createPublicClient();
  const { error } = await supabase.from("estructuras").insert(row);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ id }, { status: 201 });
}
