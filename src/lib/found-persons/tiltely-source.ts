import { createHash } from "node:crypto";
import type { SearchCandidateInput } from "./search-provider";

const TILTELY_URL = "https://venezuela.tiltely.com/";
const VENEZUELA_TE_BUSCA_URL = "https://venezuelatebusca.com/";
const DESAPARECIDOS_API_URL = "https://desaparecidos-terremoto-api.theempire.tech/api/personas";
const ENCUENTRALOS_API_URL = "https://encuentralos.tecnosoft.dev/api/personas";

const DEFAULT_VENEZUELA_TE_BUSCA_PAGES = 5;
const DEFAULT_API_PAGES = 5;
const API_PAGE_SIZE = 100;

type ApiPerson = {
  id?: unknown;
  nombre?: unknown;
  edad?: unknown;
  ubicacion?: unknown;
  fecha?: unknown;
  descripcion?: unknown;
  estado?: unknown;
  localizadoPor?: unknown;
  localizadoRelacion?: unknown;
  localizadoNota?: unknown;
  updatedAt?: unknown;
};

type ApiPeopleResponse = {
  items?: ApiPerson[];
  totalPages?: number;
};

type SourceName = "venezuelatebusca" | "desaparecidos_terremoto" | "encuentralos";

function configuredLimit(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

function asString(value: unknown) {
  if (typeof value === "string") return value.replace(/\s+/g, " ").trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function textFromHtml(html: string) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isClearlyBadName(name: string) {
  const cleaned = name.trim();
  if (cleaned.length < 5 || cleaned.length > 120) return true;
  if (/https?:|www\.|@|#|\p{Extended_Pictographic}/iu.test(cleaned)) return true;
  if (/\d/.test(cleaned)) return true;
  if (/\b(test|trusted|oracle|infinityhotel|ayudemos|no se|no sé)\b/iu.test(cleaned)) return true;
  return cleaned.split(/\s+/).filter(Boolean).length < 2;
}

function candidate(source: SourceName, id: string, fullName: string, relevantInfo: string, sourceUrl: string, raw: Record<string, unknown>): SearchCandidateInput | null {
  const normalizedName = fullName.replace(/\s+/g, " ").trim();
  if (isClearlyBadName(normalizedName)) return null;

  return {
    fullName: normalizedName,
    relevantInfo: relevantInfo.replace(/\s+/g, " ").trim().slice(0, 5000) || null,
    sourceUrl,
    sourceHash: createHash("sha256").update(`${source}:${id}:${normalizedName}`).digest("hex"),
    raw: { provider: "tiltely", source, ...raw },
  };
}

function extractTiltelyLinks(html: string) {
  const links = new Set<string>();
  for (const match of html.matchAll(/href=["']([^"']+)["']/gi)) {
    try {
      const url = new URL(match[1], TILTELY_URL);
      links.add(url.origin + url.pathname.replace(/\/$/, ""));
    } catch {
      // ignore invalid links
    }
  }
  return links;
}

function parseVenezuelaTeBuscaPage(html: string, page: number) {
  const text = textFromHtml(html);
  const section = text.match(/Registrar persona(.+?)Cargar más/u)?.[1] ?? "";
  const chunks = section.split(/(?=Localizada)/u).filter((chunk) => chunk.startsWith("Localizada"));
  const candidates: SearchCandidateInput[] = [];

  chunks.forEach((chunk, index) => {
    const cleaned = chunk
      .replace(/^Localizada/u, "")
      .replace(/^(Hospitalizada|Fallecida)/u, "$1 · ")
      .trim();

    const marker = cleaned.match(/(?=\d{1,3}\s+años\b|\d[\d.]{4,}\s+-\s*|\b(?:femenino|masculino|otro)\b|\d{1,2}\s+jun\.\s+2026)/iu);
    if (!marker || marker.index === undefined) return;

    const fullName = cleaned.slice(0, marker.index).trim();
    const details = cleaned.slice(marker.index).trim();
    const sourceUrl = `${VENEZUELA_TE_BUSCA_URL}?status=found&page=${page}`;
    const id = `${page}:${index}:${fullName}:${details.slice(-40)}`;
    const item = candidate(
      "venezuelatebusca",
      id,
      fullName,
      `VenezuelaTeBusca · Localizada · ${details}`,
      sourceUrl,
      { page, index, details },
    );
    if (item) candidates.push(item);
  });

  return candidates;
}

async function scrapeVenezuelaTeBusca(enabled: boolean) {
  if (!enabled) return { candidates: [], errors: [] };

  const candidates: SearchCandidateInput[] = [];
  const errors: string[] = [];
  const pageLimit = configuredLimit("TILTELY_VENEZUELA_TE_BUSCA_PAGES", DEFAULT_VENEZUELA_TE_BUSCA_PAGES);

  for (let page = 1; page <= pageLimit; page += 1) {
    const url = new URL(VENEZUELA_TE_BUSCA_URL);
    url.searchParams.set("status", "found");
    url.searchParams.set("page", String(page));

    try {
      const response = await fetch(url, { headers: { Accept: "text/html" }, next: { revalidate: 300 } });
      if (!response.ok) {
        errors.push(`venezuelatebusca page ${page}: ${response.status}`);
        continue;
      }
      candidates.push(...parseVenezuelaTeBuscaPage(await response.text(), page));
    } catch (error) {
      errors.push(`venezuelatebusca page ${page}: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  }

  return { candidates, errors };
}

function apiPersonToCandidate(source: Extract<SourceName, "desaparecidos_terremoto" | "encuentralos">, baseUrl: string, person: ApiPerson) {
  const id = asString(person.id);
  const fullName = asString(person.nombre);
  if (!id || !fullName) return null;

  const estado = asString(person.estado);
  if (estado !== "localizado") return null;

  const fields = [
    "Localizado",
    asString(person.edad) ? `edad: ${asString(person.edad)}` : "",
    asString(person.ubicacion) ? `ubicación: ${asString(person.ubicacion)}` : "",
    asString(person.fecha) ? `fecha: ${asString(person.fecha)}` : "",
    asString(person.descripcion) ? `descripción: ${asString(person.descripcion)}` : "",
    asString(person.localizadoPor) ? `localizado por: ${asString(person.localizadoPor)}` : "",
    asString(person.localizadoRelacion) ? `relación: ${asString(person.localizadoRelacion)}` : "",
    asString(person.localizadoNota) ? `nota: ${asString(person.localizadoNota)}` : "",
  ].filter(Boolean).join(" · ");

  return candidate(source, id, fullName, `${source === "encuentralos" ? "Encuéntralos" : "Desaparecidos Terremoto Venezuela"} · ${fields}`, `${baseUrl}?persona=${encodeURIComponent(id)}`, { id, estado, updatedAt: person.updatedAt ?? null });
}

async function scrapeApiSource(source: Extract<SourceName, "desaparecidos_terremoto" | "encuentralos">, apiUrl: string, publicUrl: string, enabled: boolean) {
  if (!enabled) return { candidates: [], errors: [] };

  const candidates: SearchCandidateInput[] = [];
  const errors: string[] = [];
  const pageLimit = configuredLimit(source === "encuentralos" ? "TILTELY_ENCUENTRALOS_API_PAGES" : "TILTELY_DESAPARECIDOS_API_PAGES", DEFAULT_API_PAGES);

  for (let page = 1; page <= pageLimit; page += 1) {
    const url = new URL(apiUrl);
    url.searchParams.set("page", String(page));
    url.searchParams.set("pageSize", String(API_PAGE_SIZE));
    url.searchParams.set("estado", "localizado");

    try {
      const response = await fetch(url, { headers: { Accept: "application/json" }, next: { revalidate: 300 } });
      if (!response.ok) {
        errors.push(`${source} page ${page}: ${response.status}`);
        continue;
      }
      const body = (await response.json().catch(() => ({}))) as ApiPeopleResponse;
      const items = Array.isArray(body.items) ? body.items : [];
      for (const person of items) {
        const item = apiPersonToCandidate(source, publicUrl, person);
        if (item) candidates.push(item);
      }
      if (items.length === 0 || (body.totalPages && page >= body.totalPages)) break;
    } catch (error) {
      errors.push(`${source} page ${page}: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  }

  return { candidates, errors };
}

export async function searchTiltelyFoundPersonCandidates(): Promise<{ candidates: SearchCandidateInput[]; errors: string[] }> {
  const errors: string[] = [];
  let links = new Set<string>();

  try {
    const response = await fetch(TILTELY_URL, { headers: { Accept: "text/html" }, next: { revalidate: 300 } });
    if (!response.ok) errors.push(`tiltely index: ${response.status}`);
    else links = extractTiltelyLinks(await response.text());
  } catch (error) {
    errors.push(`tiltely index: ${error instanceof Error ? error.message : "unknown error"}`);
  }

  // If Tiltely is temporarily unavailable, keep the known public sources enabled.
  const shouldUseKnownSources = links.size === 0;
  const hasVenezuelaTeBusca = shouldUseKnownSources || links.has("https://venezuelatebusca.com");
  const hasDesaparecidos = shouldUseKnownSources || links.has("https://desaparecidosterremotovenezuela.com");
  const hasEncuentralos = shouldUseKnownSources || links.has("https://encuentralos.tecnosoft.dev");

  const [venezuelaTeBusca, desaparecidos, encuentralos] = await Promise.all([
    scrapeVenezuelaTeBusca(hasVenezuelaTeBusca),
    scrapeApiSource("desaparecidos_terremoto", DESAPARECIDOS_API_URL, "https://desaparecidosterremotovenezuela.com/", hasDesaparecidos),
    scrapeApiSource("encuentralos", ENCUENTRALOS_API_URL, "https://encuentralos.tecnosoft.dev/", hasEncuentralos),
  ]);

  return {
    candidates: [...venezuelaTeBusca.candidates, ...desaparecidos.candidates, ...encuentralos.candidates],
    errors: [...errors, ...venezuelaTeBusca.errors, ...desaparecidos.errors, ...encuentralos.errors],
  };
}
