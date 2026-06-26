import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { normalizeDocumentId, sanitizeRelevantInfo } from "../src/lib/found-persons/sanitize";
import { searchFoundPersonCandidates, type SearchCandidateInput } from "../src/lib/found-persons/search-provider";

const DEFAULT_BOT_INGEST_URL = "https://bot-production-ed0b.up.railway.app/api/ingest";
const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";
const DEFAULT_BOT_BATCH_SIZE = 200;
const DEFAULT_BOT_BATCH_DELAY_MS = 3_100;

type Args = {
  queryLimit: number;
  postToBot: boolean;
  outputDir: string;
};

function loadDotenv(filePath: string) {
  try {
    for (const line of readFileSync(filePath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const [key, ...rest] = trimmed.split("=");
      process.env[key] ??= rest.join("=").replace(/^['\"]|['\"]$/g, "");
    }
  } catch {
    // Optional in CI/Railway.
  }
}

function envInt(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArgs(): Args {
  const args = process.argv.slice(2);
  const readValue = (name: string, fallback: string) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] ?? fallback : fallback;
  };

  return {
    queryLimit: Number(readValue("--query-limit", "1")),
    postToBot: args.includes("--post-to-bot"),
    outputDir: readValue("--output-dir", "artifacts/found-people-ingest"),
  };
}

type SourceSummary = {
  candidates: number;
  accepted: number;
  skipped: number;
  withDocumentId: number;
};

function sourceName(raw: Record<string, unknown> | undefined) {
  const source = raw?.source ?? raw?.provider;
  return typeof source === "string" && source.trim() ? source.trim().slice(0, 80) : "unknown";
}

function emptySourceSummary(): SourceSummary {
  return { candidates: 0, accepted: 0, skipped: 0, withDocumentId: 0 };
}

function incrementSourceSummary(sources: Record<string, SourceSummary>, source: string, field: keyof SourceSummary) {
  sources[source] ??= emptySourceSummary();
  sources[source][field] += 1;
}

function normalizeCandidate(candidate: SearchCandidateInput) {
  const fullName = candidate.fullName.replace(/\s+/g, " ").trim();
  const relevantInfo = sanitizeRelevantInfo(candidate.relevantInfo);
  const reasons: string[] = [];

  if (fullName.length < 2) reasons.push("name_too_short");
  if (fullName.length > 200) reasons.push("name_too_long");
  if (!/^https?:\/\//i.test(candidate.sourceUrl)) reasons.push("invalid_source_url");

  return {
    accepted: reasons.length === 0,
    reasons,
    person: {
      fullName,
      relevantInfo,
      sourceUrl: candidate.sourceUrl,
      documentId: normalizeDocumentId(candidate.documentId),
      sourceHash: candidate.sourceHash,
      raw: candidate.raw ?? {},
    },
  };
}

function providerErrorSource(error: string) {
  const match = error.match(/^([a-zA-Z0-9_.-]+)\s+(?:page|:)/);
  return match?.[1] ?? "unknown";
}

function countProviderErrorsBySource(errors: string[]) {
  const counts: Record<string, number> = {};
  for (const error of errors) {
    const source = providerErrorSource(error);
    counts[source] = (counts[source] ?? 0) + 1;
  }
  return counts;
}

async function postBatch(people: unknown[]) {
  const secret = process.env.FOUND_PEOPLE_BOT_INGEST_SECRET
    ?? process.env.INGEST_SECRET
    ?? readOptionalSecretFile("/tmp/found_people_ingest_secret");
  if (!secret) throw new Error("FOUND_PEOPLE_BOT_INGEST_SECRET or INGEST_SECRET is required when using --post-to-bot");

  const response = await fetch(process.env.FOUND_PEOPLE_BOT_INGEST_URL ?? DEFAULT_BOT_INGEST_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify({ people }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Bot ingest failed ${response.status}: ${JSON.stringify(body)}`);
  return body as { upserted: number };
}

async function captureScrapeCompleted(properties: Record<string, unknown>) {
  const apiKey = process.env.POSTHOG_API_KEY;
  if (!apiKey) return;

  const host = (process.env.POSTHOG_HOST ?? DEFAULT_POSTHOG_HOST).replace(/\/$/, "");
  const distinctId = process.env.POSTHOG_INGEST_DISTINCT_ID ?? "found_people_ingest";

  try {
    const response = await fetch(`${host}/capture/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        event: "found_people_scrape_completed",
        distinct_id: distinctId,
        properties,
      }),
    });
    if (!response.ok) console.warn(`posthog_capture_failed status=${response.status}`);
  } catch (error) {
    console.warn(`posthog_capture_failed ${error instanceof Error ? error.message : "unknown error"}`);
  }
}

function readOptionalSecretFile(filePath: string) {
  try {
    return readFileSync(filePath, "utf8").trim();
  } catch {
    return null;
  }
}

async function main() {
  loadDotenv(".env.local");
  const args = parseArgs();
  const startedAt = new Date();
  const result = await searchFoundPersonCandidates(args.queryLimit);

  const accepted = [];
  const skipped = [];
  const sources: Record<string, SourceSummary> = {};
  for (const candidate of result.candidates) {
    const source = sourceName(candidate.raw);
    incrementSourceSummary(sources, source, "candidates");

    const normalized = normalizeCandidate(candidate);
    if (normalized.accepted) {
      accepted.push(normalized.person);
      incrementSourceSummary(sources, source, "accepted");
      if (normalized.person.documentId) incrementSourceSummary(sources, source, "withDocumentId");
    } else {
      skipped.push({ ...normalized.person, reasons: normalized.reasons });
      incrementSourceSummary(sources, source, "skipped");
    }
  }

  let upserted = 0;
  if (args.postToBot && accepted.length > 0) {
    const batchSize = Math.min(envInt("FOUND_PEOPLE_BOT_INGEST_BATCH_SIZE", DEFAULT_BOT_BATCH_SIZE), 200);
    const batchDelayMs = envInt("FOUND_PEOPLE_BOT_INGEST_BATCH_DELAY_MS", DEFAULT_BOT_BATCH_DELAY_MS);
    for (let index = 0; index < accepted.length; index += batchSize) {
      if (index > 0) await sleep(batchDelayMs);
      upserted += (await postBatch(accepted.slice(index, index + batchSize))).upserted ?? 0;
    }
  }

  mkdirSync(args.outputDir, { recursive: true });
  const filename = `ingest-${startedAt.toISOString().replace(/[:.]/g, "-")}.json`;
  const outputPath = path.join(args.outputDir, filename);
  const finishedAt = new Date();
  const report = {
    ok: true,
    dryRun: !args.postToBot,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    queryLimit: args.queryLimit,
    counts: {
      candidates: result.candidates.length,
      accepted: accepted.length,
      skipped: skipped.length,
      rejectedByProvider: result.rejected?.length ?? 0,
      providerErrors: result.errors.length,
      upserted,
    },
    sources,
    providerErrors: result.errors,
    accepted,
    skipped,
    rejectedByProvider: result.rejected ?? [],
  };

  writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
  await captureScrapeCompleted({
    ok: true,
    dryRun: !args.postToBot,
    postedToBot: args.postToBot,
    queryLimit: args.queryLimit,
    durationMs: finishedAt.getTime() - startedAt.getTime(),
    candidates: report.counts.candidates,
    accepted: report.counts.accepted,
    skipped: report.counts.skipped,
    rejectedByProvider: report.counts.rejectedByProvider,
    providerErrors: report.counts.providerErrors,
    upserted: report.counts.upserted,
    sources,
    providerErrorsBySource: countProviderErrorsBySource(result.errors),
    sourceCount: Object.keys(sources).length,
    withDocumentId: Object.values(sources).reduce((total, source) => total + source.withDocumentId, 0),
  });
  console.log(JSON.stringify({ outputPath, counts: report.counts, sources }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
