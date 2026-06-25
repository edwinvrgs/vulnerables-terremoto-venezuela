import type { SupabaseClient } from "@supabase/supabase-js";
import type { SearchCandidateInput } from "./search-provider";

type FoundPersonInsert = {
  nombre_completo: string;
  informacion_relevante: string | null;
  fuente_url: string;
  hash_fuente: string;
  raw: Record<string, unknown>;
};

export function toFoundPersonInsert(candidate: SearchCandidateInput): FoundPersonInsert {
  return {
    nombre_completo: candidate.fullName,
    informacion_relevante: candidate.relevantInfo,
    fuente_url: candidate.sourceUrl,
    hash_fuente: candidate.sourceHash,
    raw: candidate.raw ?? {},
  };
}

export async function upsertFoundPersonCandidates(
  supabase: SupabaseClient,
  candidates: SearchCandidateInput[],
) {
  if (candidates.length === 0) return { data: [], error: null };

  return supabase
    .from("personas_encontradas")
    .upsert(candidates.map(toFoundPersonInsert), { onConflict: "hash_fuente", ignoreDuplicates: true })
    .select("id,nombre_completo,fuente_url");
}
