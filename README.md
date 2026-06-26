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
TILTELY_VENEZUELA_TE_BUSCA_PAGES=5
TILTELY_DESAPARECIDOS_API_PAGES=5
TILTELY_ENCUENTRALOS_API_PAGES=5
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

Tiltely-linked source scraping is part of the same ingestion process. It currently reads found/localized people from public citizen sources listed by `https://venezuela.tiltely.com/`, with per-source page limits controlled by `TILTELY_VENEZUELA_TE_BUSCA_PAGES`, `TILTELY_DESAPARECIDOS_API_PAGES`, and `TILTELY_ENCUENTRALOS_API_PAGES`.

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
