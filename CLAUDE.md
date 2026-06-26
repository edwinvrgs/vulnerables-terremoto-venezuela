# CLAUDE.md

## Current architecture

This repo is a Next.js public aid site plus a public `/encontrados` page that reads found-person data from the Telegram bot API.

- Framework: Next.js 16 App Router, React 19, TypeScript, Tailwind v4.
- Public found-people data source: `FOUND_PEOPLE_BOT_PUBLIC_API_URL` / `https://bot-production-ed0b.up.railway.app/api/v1/found-people`.
- Private found-people ingestion: `npm run ingest:found-people:bot`, which posts to the bot's private `/api/ingest` endpoint with `FOUND_PEOPLE_BOT_INGEST_SECRET`.
- No database client is configured in this repo. Registration/update APIs intentionally return 503 until a new persistence backend is chosen.

## Rules

- Do not add a database SDK or persistence backend without an explicit product decision.
- Keep UI copy in Spanish.
- Code/types/JSON fields can remain English where already established.
- Do not expose private ingestion secrets or SocialCrawl keys.
- Found-person OCR/social candidates must be auditable and should preserve source URLs.
