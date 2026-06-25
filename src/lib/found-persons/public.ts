import { createPublicClient } from "@/lib/supabase/public";
import type { PublicFoundPerson } from "./types";

type PublicFoundPersonRow = {
  nombre_completo: string;
  informacion_relevante: string | null;
  fuente_url: string;
};

export async function getPersonasEncontradasPublicas(): Promise<PublicFoundPerson[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("personas_encontradas_publicas");
    if (error || !data) {
      if (error) console.error("personas_encontradas_publicas:", error.message);
      return [];
    }
    return (data as PublicFoundPersonRow[]).map((person) => ({
      fullName: person.nombre_completo,
      relevantInfo: person.informacion_relevante,
      sourceUrl: person.fuente_url,
    }));
  } catch (error) {
    console.error("personas_encontradas_publicas threw:", error);
    return [];
  }
}
