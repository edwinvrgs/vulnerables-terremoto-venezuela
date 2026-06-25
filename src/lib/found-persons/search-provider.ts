import { createHash } from "node:crypto";
import { buildFoundPersonSocialQueries, buildFoundPersonWebQueries } from "./queries";
import { extractFoundPerson } from "./extract-person";
import { searchGithubOcrCandidates } from "./ocr-github-source";
import type { FoundPersonPlatform } from "./types";
import { isHttpUrl } from "@/lib/security/request";

export type SearchCandidateInput = {
  plataforma: FoundPersonPlatform;
  url: string;
  titulo: string | null;
  texto: string | null;
  nombre_detectado: string | null;
  ubicacion_detectada: string | null;
  score_confianza: number;
  hash_fuente: string;
  raw: Record<string, unknown>;
};

export type SearchProviderResult = {
  candidates: SearchCandidateInput[];
  errors: string[];
};

type SocialCrawlEnvelope = {
  success?: boolean;
  platform?: string;
  endpoint?: string;
  request_id?: string;
  data?: unknown;
  error?: { message?: string; type?: string; status?: number };
};

type BraveResult = {
  title?: string;
  url?: string;
  description?: string;
};

type BraveResponse = {
  web?: { results?: BraveResult[] };
};

type CandidateSource = {
  provider: "socialcrawl" | "brave" | "github_ocr";
  query: string;
  url: string;
  title: string | null;
  text: string | null;
  platform?: string | null;
  requestId?: string | null;
};

const SOCIALCRAWL_BASE_URL = "https://www.socialcrawl.dev/v1";
const SOCIAL_SOURCE_HOSTS = ["x.com", "twitter.com", "instagram.com", "facebook.com", "tiktok.com"];

function platformFromUrl(url: string): FoundPersonPlatform {
  const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  if (host === "x.com" || host === "twitter.com") return "x";
  if (host.endsWith("instagram.com")) return "instagram";
  if (host.endsWith("facebook.com")) return "facebook";
  if (host.endsWith("tiktok.com")) return "tiktok";
  return "web";
}

function isSocialUrl(url: string) {
  const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  return SOCIAL_SOURCE_HOSTS.some((sourceHost) => host === sourceHost || host.endsWith(`.${sourceHost}`));
}

export function canonicalizeSourceUrl(value: string) {
  const url = new URL(value);
  url.hash = "";
  url.searchParams.sort();
  return url.toString();
}

export function hashSource(url: string) {
  return createHash("sha256").update(canonicalizeSourceUrl(url)).digest("hex");
}

function toStringValue(value: unknown) {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}

function readPath(record: unknown, paths: string[][]) {
  for (const path of paths) {
    let current: unknown = record;
    for (const key of path) {
      if (!current || typeof current !== "object" || !(key in current)) {
        current = undefined;
        break;
      }
      current = (current as Record<string, unknown>)[key];
    }
    const value = toStringValue(current);
    if (value) return value;
  }
  return null;
}

function findFirstUrl(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return isHttpUrl(value) ? value : null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const url = findFirstUrl(item);
      if (url) return url;
    }
    return null;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["url", "post_url", "permalink", "link", "source_url"]) {
      const url = findFirstUrl(record[key]);
      if (url) return url;
    }
    for (const nested of Object.values(record)) {
      const url = findFirstUrl(nested);
      if (url) return url;
    }
  }
  return null;
}

function extractItems(data: unknown): unknown[] {
  if (!data || typeof data !== "object") return [];
  const record = data as Record<string, unknown>;
  if (Array.isArray(record.items)) return record.items;
  if (Array.isArray(record.results)) return record.results;
  if (Array.isArray(record.breakdown)) return record.breakdown;
  if (Array.isArray(record.posts)) return record.posts;
  return [];
}

function toCandidate(source: CandidateSource): SearchCandidateInput | null {
  if (!isHttpUrl(source.url)) return null;
  const canonicalUrl = canonicalizeSourceUrl(source.url);
  const text = [source.title, source.text].filter(Boolean).join(". ");
  const extracted = extractFoundPerson(text);

  const platform = platformFromUrl(canonicalUrl);

  return {
    plataforma: platform,
    url: canonicalUrl,
    titulo: source.title?.slice(0, 300) ?? null,
    texto: source.text?.slice(0, 5000) ?? null,
    ...extracted,
    hash_fuente: hashSource(canonicalUrl),
    raw: {
      provider: source.provider,
      query: source.query,
      platform: source.platform ?? platform,
      request_id: source.requestId ?? null,
    },
  };
}

async function searchSocialCrawl(queryLimit: number): Promise<SearchProviderResult> {
  const apiKey = process.env.SOCIALCRAWL_API_KEY;
  if (!apiKey) return { candidates: [], errors: ["SOCIALCRAWL_API_KEY is not configured; skipped social search"] };

  const candidates: SearchCandidateInput[] = [];
  const errors: string[] = [];

  for (const query of buildFoundPersonSocialQueries(queryLimit)) {
    try {
      const url = new URL(`${SOCIALCRAWL_BASE_URL}/search/everywhere`);
      url.searchParams.set("query", query);
      url.searchParams.set("lookback_days", "30");
      url.searchParams.set("sources", "twitter,instagram,facebook,tiktok");

      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "x-api-key": apiKey,
        },
        next: { revalidate: 0 },
      });
      const envelope = (await response.json().catch(() => ({}))) as SocialCrawlEnvelope;

      if (!response.ok || envelope.success === false) {
        errors.push(`${query}: SocialCrawl failed with ${response.status}${envelope.error?.message ? ` (${envelope.error.message})` : ""}`);
        continue;
      }

      for (const item of extractItems(envelope.data)) {
        const sourceUrl = findFirstUrl(item);
        if (!sourceUrl || !isSocialUrl(sourceUrl)) continue;

        const title = readPath(item, [
          ["title"],
          ["post", "title"],
          ["author", "display_name"],
          ["post", "author", "display_name"],
        ]);
        const text = readPath(item, [
          ["text"],
          ["content"],
          ["description"],
          ["caption"],
          ["post", "content", "text"],
          ["post", "text"],
        ]);

        const candidate = toCandidate({
          provider: "socialcrawl",
          query,
          url: sourceUrl,
          title,
          text,
          platform: envelope.platform,
          requestId: envelope.request_id,
        });
        if (candidate) candidates.push(candidate);
      }
    } catch (error) {
      errors.push(`${query}: ${error instanceof Error ? error.message : "unknown SocialCrawl error"}`);
    }
  }

  return { candidates, errors };
}

async function searchBraveWeb(queryLimit: number): Promise<SearchProviderResult> {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY;
  if (!apiKey) return { candidates: [], errors: [] };

  const candidates: SearchCandidateInput[] = [];
  const errors: string[] = [];

  for (const query of buildFoundPersonWebQueries(queryLimit)) {
    try {
      const url = new URL("https://api.search.brave.com/res/v1/web/search");
      url.searchParams.set("q", query);
      url.searchParams.set("country", "VE");
      url.searchParams.set("search_lang", "es");
      url.searchParams.set("count", "10");

      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "X-Subscription-Token": apiKey,
        },
        next: { revalidate: 0 },
      });

      if (!response.ok) {
        errors.push(`${query}: Brave Search failed with ${response.status}`);
        continue;
      }

      const data = (await response.json()) as BraveResponse;
      for (const result of data.web?.results ?? []) {
        if (!result.url || !isHttpUrl(result.url) || isSocialUrl(result.url)) continue;

        const candidate = toCandidate({
          provider: "brave",
          query,
          url: result.url,
          title: result.title ?? null,
          text: result.description ?? null,
        });
        if (candidate) candidates.push(candidate);
      }
    } catch (error) {
      errors.push(`${query}: ${error instanceof Error ? error.message : "unknown Brave error"}`);
    }
  }

  return { candidates, errors };
}

export async function searchFoundPersonCandidates(queryLimit = 8): Promise<SearchProviderResult> {
  const [social, web, githubOcr] = await Promise.all([
    searchSocialCrawl(queryLimit),
    searchBraveWeb(Math.min(queryLimit, 8)),
    searchGithubOcrCandidates(),
  ]);

  const byUrl = new Map<string, SearchCandidateInput>();
  for (const candidate of [...social.candidates, ...web.candidates, ...githubOcr.candidates]) {
    const existing = byUrl.get(candidate.url);
    if (!existing || candidate.score_confianza > existing.score_confianza) {
      byUrl.set(candidate.url, candidate);
    }
  }

  return {
    candidates: [...byUrl.values()].sort((a, b) => b.score_confianza - a.score_confianza),
    errors: [...social.errors, ...web.errors, ...githubOcr.errors],
  };
}
