import type { SearchCandidateInput } from "./search-provider";

type QueryResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

type CandidateInsertResult = {
  id: string;
  url: string;
  score_confianza: number;
  nombre_detectado: string | null;
};

type CandidateQueryBuilder = {
  upsert: (
    rows: SearchCandidateInput[],
    options: { onConflict: string; ignoreDuplicates: boolean },
  ) => {
    select: (columns: string) => PromiseLike<QueryResult<CandidateInsertResult[]>>;
  };
};

type CandidateSupabaseClient = {
  from: (table: "candidatos_persona_encontrada") => CandidateQueryBuilder;
};

export async function upsertFoundPersonCandidates(
  supabase: CandidateSupabaseClient,
  candidates: SearchCandidateInput[],
) {
  if (candidates.length === 0) {
    return { data: [], error: null } satisfies QueryResult<CandidateInsertResult[]>;
  }

  return supabase
    .from("candidatos_persona_encontrada")
    .upsert(candidates, { onConflict: "hash_fuente", ignoreDuplicates: true })
    .select("id,url,score_confianza,nombre_detectado");
}
