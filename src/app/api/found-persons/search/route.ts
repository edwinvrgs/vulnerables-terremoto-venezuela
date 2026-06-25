import { NextResponse } from "next/server";
import { z } from "zod";
import { searchFoundPersonCandidates } from "@/lib/found-persons/search-provider";
import { createAdminClient } from "@/lib/supabase/admin";

const BodySchema = z.object({
  // SocialCrawl fans each query out to multiple platforms. Keep the cap low to
  // avoid burning credits accidentally from a cron/manual trigger.
  queryLimit: z.number().int().min(1).max(8).default(4),
});

function requireCronSecret(request: Request) {
  const auth = request.headers.get("authorization");
  const expected = process.env.FOUND_PERSONS_CRON_SECRET;

  if (!expected) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "FOUND_PERSONS_CRON_SECRET is not configured; refusing to run search ingestion" },
        { status: 503 },
      );
    }
    return null;
  }

  if (auth !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}

export async function POST(request: Request) {
  const authError = requireCronSecret(request);
  if (authError) return authError;

  let supabase: ReturnType<typeof createAdminClient>;
  try {
    supabase = createAdminClient();
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Supabase admin client is not configured" },
      { status: 500 },
    );
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid search payload", details: parsed.error.flatten() }, { status: 400 });
  }

  let searchResult: Awaited<ReturnType<typeof searchFoundPersonCandidates>>;
  try {
    searchResult = await searchFoundPersonCandidates(parsed.data.queryLimit);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Search provider failed" },
      { status: 500 },
    );
  }

  if (searchResult.candidates.length === 0) {
    return NextResponse.json({ inserted: 0, candidates: [], errors: searchResult.errors });
  }

  const { data, error } = await supabase
    .from("candidatos_persona_encontrada")
    .upsert(searchResult.candidates, { onConflict: "hash_fuente", ignoreDuplicates: true })
    .select("id,url,score_confianza,nombre_detectado");

  if (error) {
    return NextResponse.json({ error: error.message, providerErrors: searchResult.errors }, { status: 500 });
  }

  return NextResponse.json({ inserted: data?.length ?? 0, candidates: data ?? [], errors: searchResult.errors });
}
