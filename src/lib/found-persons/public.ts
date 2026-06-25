import { createPublicClient } from "@/lib/supabase/public";

export type PublicFoundPerson = {
  nombre_completo: string;
  edad_aproximada: number | null;
  estado: string | null;
  municipio: string | null;
  ubicacion_texto: string | null;
  estado_hallazgo: string;
  confianza: string;
  fuente_url: string | null;
  fuente_plataforma: string | null;
  actualizado: string;
};

export async function getPersonasEncontradasPublicas(): Promise<PublicFoundPerson[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("personas_encontradas_publicas");
    if (error || !data) {
      if (error) console.error("personas_encontradas_publicas:", error.message);
      return [];
    }
    return data as PublicFoundPerson[];
  } catch (error) {
    console.error("personas_encontradas_publicas threw:", error);
    return [];
  }
}
