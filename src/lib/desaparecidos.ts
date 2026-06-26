import { comprimirImagen, FOTO_MAX_BYTES, FOTO_TIPOS } from "@/lib/estructuras";

export type PersonaDesaparecida = {
  numero_caso: string;
  primer_nombre: string;
  primer_apellido: string;
  edad: number | null;
  direccion: string | null;
  estado: string | null;
  municipio: string | null;
  foto_url: string | null;
  estado_busqueda: "sin_contacto" | "localizado";
  sin_contacto_desde: string | null;
  nombre_voluntario: string | null;
  telefono_voluntario: string | null;
  created_at: string;
};

/** Public gallery — calls the SECURITY DEFINER RPC since anon can't SELECT `casos` directly. */
export async function listarDesaparecidos(): Promise<PersonaDesaparecida[]> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { data, error } = await supabase.rpc("listar_desaparecidos");
  if (error) throw new Error(error.message);
  return (data ?? []) as PersonaDesaparecida[];
}

/**
 * Marks a report as found. Requires the case number or the reporter's phone
 * as a verification code so a stranger can't mark someone as found by
 * mistake or as a prank — the RPC checks the match server-side.
 */
export async function marcarLocalizado(numeroCaso: string, codigo: string): Promise<boolean> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const { data, error } = await supabase.rpc("marcar_localizado", {
    p_numero_caso: numeroCaso,
    p_codigo: codigo,
  });
  if (error) throw new Error(error.message);
  return Boolean(data);
}

/** Uploads the person's photo to the public `personas-fotos` bucket. Returns the public URL. */
export async function subirFotoPersona(file: File): Promise<string> {
  if (!FOTO_TIPOS.includes(file.type)) {
    throw new Error("Formato no admitido. Usa JPG, PNG o WEBP.");
  }
  if (file.size > FOTO_MAX_BYTES) {
    throw new Error("La imagen es demasiado grande (máx. 8 MB).");
  }
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const blob = await comprimirImagen(file);
  const nombre = `${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from("personas-fotos")
    .upload(nombre, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error("No se pudo subir la foto. Intenta de nuevo.");
  const { data } = supabase.storage.from("personas-fotos").getPublicUrl(nombre);
  return data.publicUrl;
}
