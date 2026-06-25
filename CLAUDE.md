# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A mobile-first web app to coordinate earthquake disaster relief in Venezuela. Spec docs are authoritative for product decisions:

- `docs/REQUIREMENTS.md` — functional spec (features, field-level form definitions).
- `docs/TECH_STACK.md` — original technical plan. **Note:** the build intentionally deviates from a few points in this doc (see "Deviations" below); where they conflict, the code + this file win.

Three surfaces:

| Route | Audience | Auth | Status |
|---|---|---|---|
| `/` | Public | None — landing, **zero PII**, aggregate stats/map only | Built |
| `/registro` | Victims / volunteers | None — multi-step form, offline-capable | Built |
| `/dashboard` | Aid coordinators | Public request page; approved coordinators see cases | Built MVP |

## Stack (as built)

**Next.js 16** (App Router, Turbopack, `src/` dir) · React 19 · TypeScript · **Tailwind v4** (CSS-first config in `src/app/globals.css`, no `tailwind.config`) · Supabase (`@supabase/ssr` + `@supabase/supabase-js`) · React Hook Form + **Zod v4** · **react-leaflet v5** + OpenStreetMap (no API key) · `qrcode` (server-rendered SVG) · ESLint 9 flat config.

> ⚠️ This is Next.js 16, which postdates the model's training data and has breaking changes. `AGENTS.md` (generated, do not delete) points to bundled docs in `node_modules/next/dist/docs/`. **Read the relevant guide there before writing Next-specific code.** Notably: middleware is now **`proxy.ts`**; `cookies()`/`params`/`searchParams` are async; `fetch`/DB reads are not cached by default.

## Commands

```bash
npm run dev      # dev server (Turbopack)
npm run build    # production build (also typechecks)
npm run start    # serve the production build
npm run lint     # ESLint
npx tsc --noEmit # typecheck only
```

**Database setup is manual:** paste `supabase/schema.sql` into the Supabase SQL Editor and run it (idempotent). Until you do, the landing page shows zeros and form submissions fail — both are handled gracefully. See `supabase/README.md`.

**Env:** `.env.local` holds `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the new `sb_publishable_…` key format — not the legacy anon JWT). Never put the secret/service key in a `NEXT_PUBLIC_` var.

## Architecture notes that span multiple files

**Spanish is the domain language.** Tables, columns, and enum string values are Spanish slugs (`casos`, `personas_grupo`, status `pendiente|asignado|en_camino|atendido|cerrado|duplicado`, housing `destruida|dano_grave|…`). The canonical option sets live in `src/lib/constants.ts` and **must stay in sync with the slugs in `supabase/schema.sql`**. Don't anglicize identifiers; UI copy is Spanish.

**Two Supabase clients, used deliberately** (`src/lib/supabase/`):
- `public.ts` — **cookieless** client for public aggregate reads. The landing page (`/`) uses it so it can stay ISR-cached (`export const revalidate = 60`), shielding the DB during traffic spikes. Use only for data anyone may read.
- `server.ts` — cookie-based client (async, `await cookies()`) for authenticated dashboard/server work.
- `client.ts` — browser client for the registration form's anon inserts.

**Public landing reads only aggregates.** RLS blocks anon from selecting `casos`, so `/` calls two `SECURITY DEFINER` RPCs that return zero-PII data: `estadisticas_publicas()` (counters + chart distributions) and `mapa_agregado()` (points by sector, coordinates coarsened to ~1 km). See `src/lib/stats.ts`. Don't make the landing query rows directly.

**Coordinator dashboard access.** `/dashboard` is visible to everyone for access requests and magic-link login, but case data is gated twice: server routes check `es_coordinador_aprobado()` and RLS only allows victim-row SELECT/UPDATE when the authenticated user has an active row in `coordinadores_aprobados` (matched by `user_id` or email). Do not loosen policies back to generic `authenticated`.

**Anon submission generates its own UUIDs.** Because anon can INSERT but not SELECT, `.insert().select()` can't return the new id. `src/lib/submit.ts` generates `casos.id` / `personas_grupo.id` client-side (`crypto.randomUUID()`) so child rows can reference them with no round-trip. Case number (`VEN-YYYY-XXXXXXXX`) is likewise client-side.

**Priority score = one recompute path** (`supabase/schema.sql`). The `BEFORE INSERT/UPDATE` trigger on `casos` recomputes the full 0–100 score from the row's own fields (`fn_caso_fields_score`) **plus** its group + medical contributions (`fn_grupo_medico_score`). Inserts/updates/deletes on `personas_grupo` / `condiciones_medicas` just "touch" the parent caso (`updated_at = now()`), which re-fires that trigger. To change weights, edit those two functions and keep `REQUIREMENTS.md §7.4` in sync. (This replaces the doc's two-separate-triggers sketch.)

**`condiciones_medicas` ownership.** Attaches to **exactly one** of `caso_id` (primary victim) or `persona_grupo_id` (a group member) — `one_owner` CHECK. `src/lib/submit.ts` honors this.

**Offline (Phase 1).** `src/lib/draft.ts` auto-saves the in-progress form to localStorage; `src/lib/submit.ts` queues completed-but-unsent reports in `pending_submissions_v1` and flushes on the `online` event (wired in `RegistroWizard.tsx`). No service worker / IndexedDB yet.

**Location + geocoding.** `src/data/venezuela.ts` is the generated estado→municipio dataset (parroquia/sector are free text). `src/lib/geocoding.ts` does address→lat/lng via Nominatim (no key; debounce, low volume), plus device GPS. Leaflet touches `window`, so every map is a client component dynamically imported with `{ ssr: false }` via a `*Lazy` wrapper, using an asset-free `divIcon` (default marker PNGs break under bundlers).

**Form structure.** `src/components/form/fields.tsx` = RHF-integrated accessible primitives (44px tap targets, Spanish errors). `src/components/registro/` = the wizard + one component per step + reusable `BloqueMedico`. Validation is one Zod schema (`src/lib/schemas.ts`); the wizard validates per-step with `trigger([sectionKey])`.

## Deviations from `docs/TECH_STACK.md` (intentional)

- **Next 16 / React 19 / Tailwind v4**, not Next 14 / Tailwind 3 (`@latest` moved on; react-leaflet 5 covers React 19).
- **No generated `edad` column.** Postgres rejects a STORED generated column built on `AGE()` (not immutable). Age is derived in app/SQL from `fecha_nacimiento` (`src/lib/age.ts`).
- **Priority via single recompute path**, not two independent triggers (see above).
- **Charts are hand-rolled** (`BarList`, Tailwind) — no chart dependency.

## Out of scope for v1 — do not build unless asked

Photo/damage uploads (v2 — housing condition + damage % already captured), WhatsApp/SMS confirmations, multilingual support (Spanish only), regional access control for coordinators, donation/payment, native apps, GeoJSON export, anonymized public export. Tracked in `REQUIREMENTS.md §9` and `TECH_STACK.md` "Open for Phase 2".
