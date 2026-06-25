import assert from "node:assert/strict";
import { searchFoundPersonCandidates } from "../src/lib/found-persons/search-provider";
import { upsertFoundPersonCandidates } from "../src/lib/found-persons/ingest";

async function main() {
  const originalFetch = globalThis.fetch;
  process.env.SOCIALCRAWL_API_KEY = "test_socialcrawl_key";
  delete process.env.BRAVE_SEARCH_API_KEY;

  const socialCrawlResponses: Record<string, unknown> = {
    "/v1/search/everywhere": {
      success: true,
      platform: "search",
      endpoint: "/v1/search/everywhere",
      data: {
        items: [
          {
            post: {
              url: "https://www.tiktok.com/@rescate/video/123?utm_source=test#comments",
              title: "Persona encontrada",
              content: {
                text: "Encontrada a Maria Perez en refugio La Carlota después del terremoto Venezuela.",
              },
            },
          },
        ],
      },
      credits_used: 0,
      credits_remaining: 999,
      request_id: "mock-socialcrawl-everywhere",
      cached: false,
    },
  };

  globalThis.fetch = async (input) => {
    const requestUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(requestUrl);
    const body = socialCrawlResponses[url.pathname] ?? {
      success: true,
      platform: "mock",
      endpoint: url.pathname,
      data: { items: [] },
      credits_used: 0,
      credits_remaining: 999,
      request_id: `mock-${url.pathname}`,
      cached: false,
    };

    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const result = await searchFoundPersonCandidates(1);
  assert.equal(result.errors.length, 0);
  assert.equal(result.candidates.length, 1);

  const [candidate] = result.candidates;
  assert.equal(candidate.plataforma, "tiktok");
  assert.equal(candidate.url, "https://www.tiktok.com/@rescate/video/123?utm_source=test");
  assert.equal(candidate.nombre_detectado, "Maria Perez");
  assert.equal(candidate.ubicacion_detectada, "refugio La Carlota después del terremoto Venezuela.");
  assert.equal(candidate.raw.provider, "socialcrawl");

  const calls: unknown[] = [];
  const mockSupabase = {
    from(table: "candidatos_persona_encontrada") {
      calls.push({ step: "from", table });
      return {
        upsert(rows: typeof result.candidates, options: { onConflict: string; ignoreDuplicates: boolean }) {
          calls.push({ step: "upsert", rows, options });
          return {
            async select(columns: string) {
              calls.push({ step: "select", columns });
              return {
                data: rows.map((row, index) => ({
                  id: `mock-${index}`,
                  url: row.url,
                  score_confianza: row.score_confianza,
                  nombre_detectado: row.nombre_detectado,
                })),
                error: null,
              };
            },
          };
        },
      };
    },
  };

  const upsertResult = await upsertFoundPersonCandidates(mockSupabase, result.candidates);
  assert.equal(upsertResult.error, null);
  assert.equal(upsertResult.data?.length, 1);
  assert.deepEqual(calls[0], { step: "from", table: "candidatos_persona_encontrada" });
  assert.deepEqual((calls[1] as { options: unknown }).options, {
    onConflict: "hash_fuente",
    ignoreDuplicates: true,
  });
  assert.equal((calls[2] as { columns: string }).columns, "id,url,score_confianza,nombre_detectado");

  globalThis.fetch = originalFetch;
  console.log(JSON.stringify({
    ok: true,
    candidates: result.candidates.length,
    insertedRows: upsertResult.data?.length ?? 0,
    sample: upsertResult.data?.[0],
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
