import assert from "node:assert/strict";
import { searchFoundPersonCandidates } from "../src/lib/found-persons/search-provider";
import { upsertFoundPersonCandidates } from "../src/lib/found-persons/ingest";

async function main() {
  const originalFetch = globalThis.fetch;
  process.env.SOCIALCRAWL_API_KEY = "test_socialcrawl_key";
  delete process.env.BRAVE_SEARCH_API_KEY;

  globalThis.fetch = async (input) => {
    const requestUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(requestUrl);

    if (url.hostname === "www.socialcrawl.dev" && url.pathname === "/v1/search/everywhere") {
      return jsonResponse({
        success: true,
        data: {
          items: [{
            post: {
              url: "https://www.tiktok.com/@rescate/video/123?utm_source=test#comments",
              title: "Persona encontrada",
              content: { text: "Encontrada a Maria Perez en refugio La Carlota después del terremoto Venezuela." },
            },
          }],
        },
      });
    }

    if (url.hostname === "api.github.com" && url.pathname.includes("/git/trees/")) {
      return jsonResponse({
        tree: [{ path: "20260625/Hosp_Domingo_Luciani/CirugiaPediatrica.md", type: "blob" }],
      });
    }

    if (url.hostname === "raw.githubusercontent.com" && url.pathname.endsWith("/20260625/Hosp_Domingo_Luciani/CirugiaPediatrica.md")) {
      return new Response(`# Niños sólos en Cirugia Pediatrica Domingo Luciani

| # | Nombre | Edad |
|---|--------|------|
| 1 | Lander Sebastián | — |
| 2 | Padilla Rodoski | 4 años |
`, { status: 200, headers: { "content-type": "text/plain" } });
    }

    return jsonResponse({ success: true, data: { items: [] } });
  };

  const result = await searchFoundPersonCandidates(1);
  assert.equal(result.errors.length, 0);
  assert.equal(result.candidates.length, 3);

  const socialCandidate = result.candidates.find((candidate) => candidate.raw?.provider === "socialcrawl");
  assert.ok(socialCandidate);
  assert.equal(socialCandidate.nombre_completo, "Maria Perez");
  assert.equal(socialCandidate.fuente_url, "https://www.tiktok.com/@rescate/video/123?utm_source=test");
  assert.match(socialCandidate.informacion_relevante ?? "", /La Carlota/);

  const ocrCandidates = result.candidates.filter((candidate) => candidate.raw?.provider === "github_ocr");
  assert.equal(ocrCandidates.length, 2);
  assert.ok(ocrCandidates.some((candidate) => candidate.nombre_completo === "Lander Sebastián"));
  assert.ok(ocrCandidates.some((candidate) => candidate.nombre_completo === "Padilla Rodoski"));
  assert.ok(ocrCandidates.every((candidate) => candidate.fuente_url.includes("github.com/ecrespo/OCR-data_Terremoto_Venezuela_24062026/blob/8d503853f07f0adab9ffa08e8dd513abe699353d/")));

  const calls: unknown[] = [];
  const mockSupabase = {
    from(table: "personas_encontradas") {
      calls.push({ step: "from", table });
      return {
        upsert(rows: typeof result.candidates, options: { onConflict: string; ignoreDuplicates: boolean }) {
          calls.push({ step: "upsert", rows, options });
          return {
            async select(columns: string) {
              calls.push({ step: "select", columns });
              return {
                data: rows.map((row, index) => ({ id: `mock-${index}`, fuente_url: row.fuente_url, nombre_completo: row.nombre_completo })),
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
  assert.equal(upsertResult.data?.length, 3);
  assert.deepEqual(calls[0], { step: "from", table: "personas_encontradas" });
  assert.deepEqual((calls[1] as { options: unknown }).options, { onConflict: "hash_fuente", ignoreDuplicates: true });
  assert.equal((calls[2] as { columns: string }).columns, "id,nombre_completo,fuente_url");

  globalThis.fetch = originalFetch;
  console.log(JSON.stringify({
    ok: true,
    candidates: result.candidates.length,
    insertedRows: upsertResult.data?.length ?? 0,
    sample: upsertResult.data?.[0],
  }, null, 2));
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
