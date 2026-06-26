# Vulnerables Terremoto Venezuela

Mobile-first web app to coordinate earthquake disaster relief in Venezuela. It lets victims and volunteers submit reports, lets coordinators triage aid, and keeps the public informed through an aggregated map and statistics — all with zero PII on the public surface.

**Live:** deployed on Vercel · backed by Supabase (`kukibbonbqqqyxvglqdn`)

---

## Three surfaces

| Route | Audience | Auth | Status |
|---|---|---|---|
| `/` | Public | None — aggregate stats + map only, zero PII | Live |
| `/registro` | Victims / volunteers | None — multi-step form, offline-capable | Live |
| `/actualizar` | Victims | None — cédula + case number as capability token | Live |
| `/dashboard` | Aid coordinators | Public request page; approved coordinators see cases | Built MVP |

---

## Stack

**Next.js 16** (App Router, Turbopack, `src/`) · React 19 · TypeScript · **Tailwind v4** (CSS-first, no config file) · Supabase (`@supabase/ssr` + `@supabase/supabase-js`) · React Hook Form + **Zod v4** · **react-leaflet v5** + OpenStreetMap · `qrcode` (server-rendered SVG) · Cloudflare Turnstile · Sentry · ESLint 9 flat config

---

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | `sb_publishable_…` key (not the legacy anon JWT) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No | Cloudflare Turnstile site key — omit to skip CAPTCHA in dev |
| `TURNSTILE_SECRET_KEY` | No | Cloudflare Turnstile secret — omit to skip CAPTCHA in dev |
| `NEXT_PUBLIC_SENTRY_DSN` | No | Sentry DSN — only active in production |
| `SENTRY_ORG` | No | Sentry org slug |
| `SENTRY_PROJECT` | No | Sentry project slug |
| `SENTRY_AUTH_TOKEN` | No | Sentry auth token for source maps |
| `CRON_SECRET` | No | Bearer token for the `/api/cron/retention` endpoint |

### 3. Set up the database

Paste `supabase/schema.sql` into the Supabase SQL Editor and run it (idempotent). Until you do, the landing page shows zeros and form submissions fail — both are handled gracefully. See `supabase/README.md` for details.

### 4. Run the dev server

```bash
npm run dev
```

---

## Commands

```bash
npm run dev      # dev server (Turbopack)
npm run build    # production build (also typechecks)
npm run start    # serve the production build
npm run lint     # ESLint
npx tsc --noEmit # typecheck only
```

---

## Project structure

```
src/
  app/                  # Next.js App Router pages + API routes
    api/
      geocode/          # Nominatim proxy (adds User-Agent, 1h cache)
      submit/           # Registration submission + Turnstile verification
      actualizar/       # Victim self-update (POST=lookup, PATCH=save)
      cron/retention/   # Weekly data-retention job
    actualizar/         # /actualizar page
    dashboard/          # /dashboard public access + coordinator triage
    registro/           # /registro page
    page.tsx            # / landing page (ISR, revalidate=60)
  components/
    actualizar/         # ActualizarForm
    form/               # Reusable accessible field primitives
    registro/           # Wizard + one component per step + BloqueMedico
  data/
    venezuela.ts        # Estado → municipio dataset (24 / 335)
  lib/
    age.ts              # calcularEdad, grupoEtario
    case.ts             # VEN-YYYY-XXXXXXXX case number generator
    constants.ts        # Canonical Spanish-slug option sets (in sync with schema.sql)
    draft.ts            # localStorage autosave
    geocoding.ts        # Forward + reverse geocoding via /api/geocode proxy
    schemas.ts          # Zod schemas shared between client and server
    stats.ts            # Public aggregate reads (calls SECURITY DEFINER RPCs)
    submit.ts           # enviarReporte: online→API route, offline→queue
    supabase/
      client.ts         # Browser client (anon inserts)
      server.ts         # Cookie-based SSR client (dashboard/auth)
      public.ts         # Cookieless client (ISR-cached public reads)
      database.types.ts # Type placeholder — replace with generated types (see below)
supabase/
  schema.sql            # Full DB schema, RLS, triggers, RPCs — apply manually
  README.md             # Setup instructions
docs/
  REQUIREMENTS.md       # Functional spec (authoritative for product decisions)
  TECH_STACK.md         # Original technical plan
  plans/
    STATUS.md           # Living roadmap (done / remaining / out of scope)
    CHANGELOG.md        # History of changes
```

---

## Architecture notes

**Spanish is the domain language.** Tables, columns, and enum values are Spanish slugs. The canonical option sets live in `src/lib/constants.ts` and must stay in sync with `supabase/schema.sql`.

**Two public clients.** `public.ts` is cookieless and used only for ISR-cached reads on `/`. `client.ts` is the browser client for anon inserts. Never use the service role key in app code.

**Anon submissions generate their own UUIDs** client-side (`crypto.randomUUID()`) because anon can INSERT but not SELECT — `.insert().select()` would fail under RLS.

**Priority score** is recomputed by a single `BEFORE INSERT/UPDATE` trigger on `casos`. Child table changes (personas, conditions) "touch" the parent to re-fire it.

**Offline (Phase 1).** Draft autosaved to localStorage. Completed-but-unsent submissions queued in `pending_submissions_v1` and flushed on the `online` event.

**Geocoding** goes through `/api/geocode` (server-side proxy) to satisfy Nominatim's User-Agent requirement and avoid the provider URL leaking into the browser bundle.

**Victim self-update** uses capability-style auth: knowing cédula + case number is sufficient to update the record. Handled by `SECURITY DEFINER` RPCs (`obtener_caso_propio`, `actualizar_caso`) — anon never touches `casos` directly.

**Coordinator dashboard** is public at `/dashboard` for access requests and magic-link login. Raw victim data is available only to authenticated users with an active row in `coordinadores_aprobados`; RLS uses `es_coordinador_aprobado()` so a generic authenticated session is not enough.

---

## Generating DB types

Replace the placeholder with real types whenever the schema changes:

```bash
npx supabase login
npx supabase gen types typescript --project-id kukibbonbqqqyxvglqdn \
  > src/lib/supabase/database.types.ts
```

---

## Docs

- `docs/REQUIREMENTS.md` — functional spec (authoritative for product decisions)
- `docs/TECH_STACK.md` — original technical plan (code + `CLAUDE.md` win on conflicts)
- `docs/plans/STATUS.md` — living roadmap
- `docs/plans/CHANGELOG.md` — history of changes

---

## Colaboradores

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/jesusareyesv">
        <img src="https://github.com/jesusareyesv.png?size=80" width="60" alt="jesusareyesv" style="border-radius:50%"/><br/>
        <sub><b>jesusareyesv</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/edwinvrgs">
        <img src="https://github.com/edwinvrgs.png?size=80" width="60" alt="edwinvrgs" style="border-radius:50%"/><br/>
        <sub><b>edwinvrgs</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/ohernandezdev">
        <img src="https://github.com/ohernandezdev.png?size=80" width="60" alt="ohernandezdev" style="border-radius:50%"/><br/>
        <sub><b>ohernandezdev</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/restropio-cmyk">
        <img src="https://github.com/restropio-cmyk.png?size=80" width="60" alt="restropio-cmyk" style="border-radius:50%"/><br/>
        <sub><b>restropio-cmyk</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/rjchirinos">
        <img src="https://github.com/rjchirinos.png?size=80" width="60" alt="rjchirinos" style="border-radius:50%"/><br/>
        <sub><b>rjchirinos</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/Vctorqui">
        <img src="https://github.com/Vctorqui.png?size=80" width="60" alt="Vctorqui" style="border-radius:50%"/><br/>
        <sub><b>Vctorqui</b></sub>
      </a>
    </td>
  </tr>
</table>

---

## Contact

Issues or questions: [jesusareyesv.ve@gmail.com](mailto:jesusareyesv.ve@gmail.com)
