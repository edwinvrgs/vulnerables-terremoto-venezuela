import assert from "node:assert/strict";
import { searchFoundPersonCandidates } from "../src/lib/found-persons/search-provider";

async function main() {
  const originalFetch = globalThis.fetch;
  process.env.SOCIALCRAWL_API_KEY = "test_socialcrawl_key";
  process.env.TILTELY_VENEZUELA_TE_BUSCA_PAGES = "5";
  process.env.TILTELY_DESAPARECIDOS_API_PAGES = "5";
  process.env.TILTELY_ENCUENTRALOS_API_PAGES = "1";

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

    if (url.hostname === "venezuela.tiltely.com") {
      return new Response(`<a href="https://venezuelatebusca.com/">Venezuela Te Busca</a><a href="https://desaparecidosterremotovenezuela.com/">Desaparecidos Terremoto</a><a href="https://encuentralos.tecnosoft.dev/">Encuéntralos</a>`, { status: 200, headers: { "content-type": "text/html" } });
    }

    if (url.hostname === "venezuelatebusca.com") {
      const page = url.searchParams.get("page") ?? "1";
      if (page === "1") {
        return new Response(`Registro de personas Registrar persona LocalizadaHospitalizada Ana Victoria Rojas 26.516.890 - 22 años - femenino La Guaira 25 jun. 2026, 8:00 p. m. Cargar más`, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response(`Registro de personas Registrar persona Localizada Luis Alberto Perez 30 años - masculino La Guaira 25 jun. 2026, 7:00 p. m. 🇻🇪Venezuela te busca`, { status: 200, headers: { "content-type": "text/html" } });
    }

    if (url.hostname === "desaparecidos-terremoto-api.theempire.tech" && url.pathname === "/api/personas") {
      const page = url.searchParams.get("page") ?? "1";
      return jsonResponse({
        items: page === "1" ? [{
          id: "p-found-1",
          nombre: "Carlos Rafael Mendoza",
          edad: 41,
          ubicacion: "Hospital Periférico de Catia",
          fecha: "2026-06-24",
          descripcion: "Ingresado estable",
          estado: "localizado",
          localizadoPor: "Voluntaria",
          localizadoRelacion: "Equipo ciudadano",
          localizadoNota: "Confirmado en centro médico",
          updatedAt: 1782439799354,
        }] : [{
          id: "p-found-2",
          nombre: "Daniela Carolina Ruiz",
          edad: 29,
          ubicacion: "Caraballeda",
          fecha: "2026-06-24",
          descripcion: "Localizada en segunda página",
          estado: "localizado",
          updatedAt: 1782439799355,
        }],
        totalPages: 2,
      });
    }

    if (url.hostname === "encuentralos.tecnosoft.dev" && url.pathname === "/api/personas") {
      return jsonResponse({
        items: [{
          id: "e-found-1",
          nombre: "Luisa Fernanda Torres",
          edad: 33,
          ubicacion: "Refugio Caribe",
          fecha: "2026-06-24",
          estado: "localizado",
          localizadoNota: "Localizada con familiares",
        }],
        totalPages: 1,
      });
    }

    if (url.hostname === "api.github.com" && url.pathname.includes("/git/trees/")) {
      return jsonResponse({
        tree: [{ path: "20260625/Hosp_Domingo_Luciani/CirugiaPediatrica.md", type: "blob" }],
      });
    }

    if (url.hostname === "raw.githubusercontent.com" && url.pathname.endsWith("/20260625/Hosp_Domingo_Luciani/CirugiaPediatrica.md")) {
      return new Response(`# Niños sólos en Cirugia Pediatrica Domingo Luciani

| # | Nombre | Cédula | Edad |
|---|--------|--------|------|
| 1 | Lander Sebastián | 26.516.890 | — |
| 2 | Padilla Rodoski | — | 4 años |
`, { status: 200, headers: { "content-type": "text/plain" } });
    }

    return jsonResponse({ success: true, data: { items: [] } });
  };

  try {
    const result = await searchFoundPersonCandidates(1);
    assert.equal(result.errors.length, 0);
    assert.equal(result.candidates.length, 8);

    const socialCandidate = result.candidates.find((candidate) => candidate.raw?.provider === "socialcrawl");
    assert.ok(socialCandidate);
    assert.equal(socialCandidate.fullName, "Maria Perez");
    assert.equal(socialCandidate.sourceUrl, "https://www.tiktok.com/@rescate/video/123?utm_source=test");
    assert.match(socialCandidate.relevantInfo ?? "", /La Carlota/);

    const tiltelyCandidates = result.candidates.filter((candidate) => candidate.raw?.provider === "tiltely");
    assert.equal(tiltelyCandidates.length, 5);
    const venezuelaTeBuscaCandidate = tiltelyCandidates.find((candidate) => candidate.fullName === "Ana Victoria Rojas");
    assert.ok(venezuelaTeBuscaCandidate);
    assert.match(venezuelaTeBuscaCandidate.relevantInfo ?? "", /Hospitalizada/);
    assert.match(venezuelaTeBuscaCandidate.relevantInfo ?? "", /cédula terminada en 6890/);
    assert.doesNotMatch(venezuelaTeBuscaCandidate.relevantInfo ?? "", /26\.516\.890/);
    assert.ok(tiltelyCandidates.some((candidate) => candidate.fullName === "Luis Alberto Perez"));
    assert.ok(tiltelyCandidates.some((candidate) => candidate.fullName === "Carlos Rafael Mendoza"));
    assert.ok(tiltelyCandidates.some((candidate) => candidate.fullName === "Daniela Carolina Ruiz"));
    assert.ok(tiltelyCandidates.some((candidate) => candidate.fullName === "Luisa Fernanda Torres"));

    const ocrCandidates = result.candidates.filter((candidate) => candidate.raw?.provider === "github_ocr");
    assert.equal(ocrCandidates.length, 2);
    const landerCandidate = ocrCandidates.find((candidate) => candidate.fullName === "Lander Sebastián");
    assert.ok(landerCandidate);
    assert.equal(landerCandidate.documentId, "26516890");
    assert.match(landerCandidate.relevantInfo ?? "", /cédula terminada en 6890/);
    assert.doesNotMatch(landerCandidate.relevantInfo ?? "", /26\.516\.890/);
    assert.ok(ocrCandidates.some((candidate) => candidate.fullName === "Padilla Rodoski"));
    assert.ok(ocrCandidates.every((candidate) => candidate.sourceUrl.includes("github.com/ecrespo/OCR-data_Terremoto_Venezuela_24062026/blob/8d503853f07f0adab9ffa08e8dd513abe699353d/")));

    console.log(JSON.stringify({
      ok: true,
      candidates: result.candidates.length,
      botPayloadSample: result.candidates[0] ? {
        fullName: result.candidates[0].fullName,
        sourceUrl: result.candidates[0].sourceUrl,
        hasSourceHash: Boolean(result.candidates[0].sourceHash),
      } : null,
    }, null, 2));
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
