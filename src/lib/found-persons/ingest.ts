import type { SearchCandidateInput } from "./search-provider";

type QueryResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

type CandidateInsertResult = {
  id: string;
  nombre_completo: string;
  fuente_url: string;
};

type CandidateSupabaseClient = {
  from: (table: "personas_encontradas") => {
    upsert: (
      rows: SearchCandidateInput[],
      options: { onConflict: string; ignoreDuplicates: boolean },
    ) => {
      select: (columns: string) => PromiseLike<QueryResult<CandidateInsertResult[]>>;
    };
  };
};

export async function upsertFoundPersonCandidates(
  supabase: CandidateSupabaseClient,
  candidates: SearchCandidateInput[],
) {
  if (candidates.length === 0) {
    return { data: [], error: null } satisfies QueryResult<CandidateInsertResult[]>;
  }

  return supabase
    .from("personas_encontradas")
    .upsert(candidates, { onConflict: "hash_fuente", ignoreDuplicates: true })
    .select("id,nombre_completo,fuente_url");
}
