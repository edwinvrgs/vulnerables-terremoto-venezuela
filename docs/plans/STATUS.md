# Project Status & Roadmap

_Last updated: 2026-06-25_

**Live:** deployed on Vercel, backed by the Supabase project `kukibbonbqqqyxvglqdn`.
Public path (landing + registration) is fully working end-to-end against the
production database.

---

## ✅ Done

### Infrastructure
- Next.js 16 (App Router, Turbopack, `src/`) · React 19 · TypeScript · Tailwind v4 · ESLint 9.
- Dependencies: `@supabase/supabase-js`, `@supabase/ssr`, `react-hook-form`, `zod` v4, `@hookform/resolvers`, `react-leaflet` v5 + `leaflet`, `date-fns`, `qrcode`.
- Three Supabase clients in `src/lib/supabase/`: `client` (browser), `server` (cookie SSR, for future auth), `public` (cookieless, for ISR-cached public reads).
- Env via `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (new `sb_publishable_…` key format). `.env.example` committed; `.env.local` gitignored. Deployed to Vercel with the same vars + `NEXT_PUBLIC_SITE_URL`.

### Database (`supabase/schema.sql`, applied to prod)
- Tables: `casos`, `personas_grupo`, `condiciones_medicas`, `historial_estado`, `solicitudes_coordinador` (+ indexes).
- RLS + explicit grants: anon can **INSERT** submissions but never read/update; coordinators (authenticated) get full access.
- Priority score: single recompute path — `BEFORE` trigger on `casos` recomputes from row fields + group + medical; child tables "touch" the caso. The recompute / touch / history functions are `SECURITY DEFINER` so the anon submission path works without exposing data.
- Public RPCs (zero PII, `SECURITY DEFINER`): `estadisticas_publicas()`, `mapa_agregado()`, `existe_cedula()`.

### Public landing page (`/`)
- Hero + CTA, headline counters, aggregated Leaflet map (coordinates coarsened to ~1 km), hand-rolled charts (housing damage / food days / needs), share section (copy link, Web Share, server-rendered QR).
- ISR (`revalidate = 60`) so read traffic is cached and the DB is shielded during spikes.

### Registration form (`/registro`)
- 6-step accessible wizard: reporter → primary victim → location → situation → group → review/confirm.
- Conditional injury + chronic-condition (medical) sub-forms; dynamic group-member cards.
- Location: device GPS, address→lat/lng geocoding (Nominatim), tap-to-place map, accuracy warning.
- Cédula format validation + soft duplicate notice; estado→municipio cascading selects (24 estados / 335 municipios); parroquia/sector free text.
- Offline (Phase 1): localStorage draft autosave + pending-submission queue flushed on reconnect.
- Submission generates UUIDs + case number (`VEN-YYYY-XXXXXXXX`) client-side; confirmation screen.

### Estructuras — public damage map (`/estructuras`, `/estructuras/reportar`)
- New **public** surface: community reports of damaged buildings, blocked roads and service failures. Distinct from `casos` — no PII, so anon may read.
- **Auto-moderation, no manual approval**: 👍/👎 votes + 🚩 abuse flags drive `nivel_confianza` and `auto_oculto`, implemented as Postgres `GENERATED … STORED` columns (one source of truth, no recompute trigger).
- DB: `supabase/estructuras.sql` (additive, idempotent) — tables `estructuras` / `estructuras_votos` / `estructuras_flags`, RLS (anon SELECT visible + INSERT), and `SECURITY DEFINER` RPCs `votar_estructura` / `reportar_abuso_estructura`.
- App: `/estructuras` (Leaflet map + filters + voteable cards), `/estructuras/reportar` (RHF+Zod form, GPS/tap-to-place, Turnstile, honeypot). API routes under `/api/estructuras`. IP/phone hashed server-side (`src/lib/hash.ts`); phone hash = anti-bot "mini-usuario".
- ⚠️ **To deploy**: run `supabase/estructuras.sql` in the SQL Editor; optionally set `ESTRUCTURAS_HASH_SALT`; regenerate `database.types.ts`.

### Verified
- `tsc`, ESLint, `next build`, production server smoke test, **live DB end-to-end submission**, Vercel deploy.
- Estructuras: `tsc --noEmit` clean, ESLint clean, `next build` passes (routes `/estructuras`, `/estructuras/reportar`, `/api/estructuras[/…]` present). DB migration pending manual apply.

---

## 🔲 Remaining

### 1. Coordinator Dashboard (`/dashboard`) — the entire third surface, not started
Largest remaining body of work. Per `docs/REQUIREMENTS.md §7`:
- **Auth**: Supabase Auth (email magic link); `proxy.ts` (Next 16's renamed middleware) to protect `/dashboard/*`; server-side session handling via the cookie client.
- **Access requests**: form that writes to `solicitudes_coordinador` (table exists); super-admin approves manually via the Supabase dashboard for now.
- **Case list / triage**: table/cards with priority score; filter (estado, municipio, urgency, needs, medical flag, days-since, status); sort; search (cédula / name / case number); quick actions (assign, change status, add note).
- **Map view**: pins colored by priority, clustering, click→side panel, layer toggles.
- **Case detail**: full data (read-only + edit), status-history log, internal notes, status workflow (`pendiente → … → cerrado/duplicado`).
- **Exports**: CSV and GeoJSON; anonymized export for NGOs.
- **Admin (super-admin)**: create/revoke coordinators, merge duplicates, system stats.

### 2. Pre-launch hardening ✅ (done 2026-06-25)
- **Abuse/spam protection** ✅ — Cloudflare Turnstile CAPTCHA on the registration form. All submissions go through `/api/submit` which verifies the token server-side before inserting. Keys: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`. Omit keys in dev to bypass.
- **Victim self-update** ✅ — `/actualizar` page + `obtener_caso_propio` and `actualizar_caso` SECURITY DEFINER RPCs. Capability-style auth: cédula + case number unlocks the record.
- **DB types** ✅ — `src/lib/supabase/database.types.ts` placeholder created; `<Database>` generic wired in all three clients. Replace placeholder by running: `npx supabase login && npx supabase gen types typescript --project-id kukibbonbqqqyxvglqdn > src/lib/supabase/database.types.ts`
- **Data retention** ✅ — `ejecutar_retencion()` SQL function + `/api/cron/retention` route + Vercel cron (every Sunday 3 AM). Add `CRON_SECRET` env var. Anonymizes PII after 180 days, hard-deletes after 365.
- **Geocoding at scale** ✅ — `/api/geocode` server-side proxy adds required `User-Agent` header; `src/lib/geocoding.ts` now calls the proxy instead of Nominatim directly.
- **Observability** ✅ — `@sentry/nextjs` installed; `sentry.{client,server,edge}.config.ts` + `instrumentation.ts` + `withSentryConfig` in `next.config.ts`. Add `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` env vars.
- **Tests** — deferred to post-launch.

### 3. Accessibility / performance polish
- WCAG AA audit pass; verify <3 s load on 3G and on low-end Android (REQUIREMENTS §8.1, §8.4).
- App metadata polish: PWA manifest, OG/social images, favicon.

### 4. Offline Phase 2
- Service worker + IndexedDB queue (currently localStorage Phase 1 only).

---

## ⏸️ Out of scope for v1 (deferred to v2 — do not build unless asked)
Photo/damage uploads, WhatsApp/SMS confirmations, multilingual (Wayuunaiki/Pemón), regional access control for coordinators, donation/payment, native apps. Tracked in `REQUIREMENTS.md §9` and `TECH_STACK.md` "Open for Phase 2".

---

## Suggested next step
Build the **coordinator dashboard** (auth + triage list first, then map + case detail). Pair it with the **abuse-protection** item before announcing the form publicly — those two together make the platform usable *and* safe for a real launch.
