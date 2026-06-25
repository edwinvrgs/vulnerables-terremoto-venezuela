import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { searchFoundPersonCandidates, type SearchCandidateInput } from "../src/lib/found-persons/search-provider";

const DEFAULT_BOT_INGEST_URL = "https://bot-production-ed0b.up.railway.app/api/ingest";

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

function parseArgs(): Args {
  const args = process.argv.slice(2);
  const readValue = (name: string, fallback: string) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] ?? fallback : fallback;
  };

  return {
    queryLimit: Number(readValue("--query-limit", "4")),
    postToBot: args.includes("--post-to-bot"),
    outputDir: readValue("--output-dir", "artifacts/found-people-ingest"),
  };
}

function normalizeCandidate(candidate: SearchCandidateInput) {
  const nombre_completo = candidate.nombre_completo.replace(/\s+/g, " ").trim();
  const informacion_relevante = candidate.informacion_relevante?.slice(0, 5000) ?? null;
  const reasons: string[] = [];

  if (nombre_completo.length < 2) reasons.push("name_too_short");
  if (nombre_completo.length > 200) reasons.push("name_too_long");
  if (!/^https?:\/\//i.test(candidate.fuente_url)) reasons.push("invalid_source_url");

  return {
    accepted: reasons.length === 0,
    reasons,
    person: {
      nombre_completo,
      informacion_relevante,
      fuente_url: candidate.fuente_url,
      hash_fuente: candidate.hash_fuente,
      raw: candidate.raw ?? {},
    },
  };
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
  for (const candidate of result.candidates) {
    const normalized = normalizeCandidate(candidate);
    if (normalized.accepted) accepted.push(normalized.person);
    else skipped.push({ ...normalized.person, reasons: normalized.reasons });
  }

  let upserted = 0;
  if (args.postToBot && accepted.length > 0) {
    for (let index = 0; index < accepted.length; index += 100) {
      upserted += (await postBatch(accepted.slice(index, index + 100))).upserted ?? 0;
    }
  }

  mkdirSync(args.outputDir, { recursive: true });
  const filename = `ingest-${startedAt.toISOString().replace(/[:.]/g, "-")}.json`;
  const outputPath = path.join(args.outputDir, filename);
  const report = {
    ok: true,
    dryRun: !args.postToBot,
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
    queryLimit: args.queryLimit,
    counts: {
      candidates: result.candidates.length,
      accepted: accepted.length,
      skipped: skipped.length,
      rejectedByProvider: result.rejected?.length ?? 0,
      providerErrors: result.errors.length,
      upserted,
    },
    providerErrors: result.errors,
    accepted,
    skipped,
    rejectedByProvider: result.rejected ?? [],
  };

  writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ outputPath, counts: report.counts }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
