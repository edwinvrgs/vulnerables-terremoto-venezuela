# Ayuda Terremoto Venezuela

Public emergency-aid frontend for collecting/reporting earthquake-related information and showing a minimal public list of people found/localized.

## Current status

- `/` renders public, zero-state dashboard sections.
- `/registro` and `/actualizar` UI still exist, but online persistence is disabled until a new backend is selected.
- `/encontrados` reads from the Telegram bot API backed by Railway Postgres.
- No database SDK is used by this repo.

## Stack

Next.js 16 App Router · React 19 · TypeScript · Tailwind v4 · React Hook Form · Zod · React Leaflet/OpenStreetMap · Cloudflare Turnstile · Sentry.

## Environment

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
FOUND_PEOPLE_BOT_PUBLIC_API_URL=https://bot-production-ed0b.up.railway.app/api/v1/found-people
SOCIALCRAWL_API_KEY=
FOUND_PEOPLE_BOT_INGEST_SECRET=
FOUND_PEOPLE_BOT_INGEST_URL=https://bot-production-ed0b.up.railway.app/api/ingest
FOUND_PEOPLE_BOT_INGEST_BATCH_SIZE=200
FOUND_PEOPLE_BOT_INGEST_BATCH_DELAY_MS=3100
POSTHOG_API_KEY=
POSTHOG_HOST=https://us.i.posthog.com
POSTHOG_INGEST_DISTINCT_ID=found_people_ingest
TILTELY_VENEZUELA_TE_BUSCA_PAGES=250
TILTELY_DESAPARECIDOS_API_PAGES=250
TILTELY_ENCUENTRALOS_API_PAGES=250
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
SENTRY_DSN=
SENTRY_AUTH_TOKEN=
```

## Found people flow

The source of truth for found people is the Telegram bot `Personas Encontradas VE`, not this frontend.

- Public API: `https://bot-production-ed0b.up.railway.app/api/v1/found-people`
- Private ingestion: `POST https://bot-production-ed0b.up.railway.app/api/ingest`
- Local script: `npm run ingest:found-people:bot`

Dry run:

```bash
npm run ingest:found-people:bot
```

Publish to the bot:

```bash
FOUND_PEOPLE_BOT_INGEST_SECRET=... npm run ingest:found-people:bot -- --post-to-bot
```

Tiltely-linked source scraping is part of the same ingestion process. It reads the full link catalog from `https://venezuela.tiltely.com/`, classifies the citizen-platform links around VenezuelaTeBusca, and ingests only sources that expose found/localized people. AyudaSismo, the Telegram bot link, damage maps, official contacts, donations, and media links are intentionally skipped because they are not upstream found-person record sources. Each supported source is paginated until it reaches the source's end (`totalPages`, empty page, no `Cargar más`, or repeated page guard) or the per-source safety limit controlled by `TILTELY_VENEZUELA_TE_BUSCA_PAGES`, `TILTELY_DESAPARECIDOS_API_PAGES`, and `TILTELY_ENCUENTRALOS_API_PAGES`.

When a source includes a Venezuelan ID number, ingestion sends it as structured `documentId` digits for private bot search. Public `relevantInfo` masks document numbers as `cédula terminada en ####`.

At the end of each ingestion run, the script emits the PostHog event `found_people_scrape_completed` when `POSTHOG_API_KEY` is configured. The event reports aggregate counts only: totals, dry-run/post status, duration, source summaries, document-ID counts, and provider error counts. It never sends names, cédulas, search text, source URLs, raw records, or secrets.

## Development

```bash
npm install
npm run dev
npm run test:found-persons:mock
npm run lint
npm run build
```

## Notes

- Keep public UI copy in Spanish.
- Do not expose ingestion secrets in client code.
- The registration/update persistence path is intentionally disabled until a new backend is chosen.
