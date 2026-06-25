import { createPublicClient } from "@/lib/supabase/public";
import type { PublicFoundPerson } from "./types";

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
