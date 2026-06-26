# Changelog

All notable changes to this project. Dates are in YYYY-MM-DD format.

---

## 2026-06-26 — Bot search fix + source attribution + reference cards

### Fixed

- **Bot API search returning no results** (`src/app/api/buscar/route.ts`) — the route was fetching a raw paginated list (`?page=1&pageSize=10`, no search param) and filtering the 10 returned rows client-side. With 352+ total records, queries like "maria" matched nothing because the name wasn't on page 1. Fixed by passing `q` directly to the external API (`?q=<encoded>&page=…&pageSize=10`) so filtering happens server-side. Cache key changed from page number to `"${q}:${page}"` so different queries no longer share cached data. Client-side `.filter()` removed. `BotPersona` internal type updated from separate `location`+`notes` fields to `relevantInfo` (matching the actual API response shape documented in `docs/found_people_bot_api/docs.md`).

### Added

- **Source link on bot result cards** (`src/components/buscar/ResultadoPersona.tsx`) — both `ResultadoBotCard` variants (already-registered and not-yet-registered) now render a "Ver fuente →" link when `sourceUrl` is non-null, styled in purple to match the bot card theme. Lets users verify where the hospital/shelter data came from.
- **Tiltely reference card** (`src/app/page.tsx`) — compact link card in the resources section pointing to `https://venezuela.tiltely.com/` as an index of earthquake information and aid pages.
- **Bot reference card** (`src/app/page.tsx`) — card in the same resources section crediting the found-people bot that powers the "Hospital / Refugio" search results, with links to `https://t.me/encontrados_ve_bot` (Telegram) and `https://github.com/edwinvrgs/found-people-ve-bot` (source code).

---

## 2026-06-26 — Damnificados model + search-first landing

Full rework of the data model and the public-facing surfaces.

### Added

- **`damnificados` table** (migration `20260625000009`) — flat one-person-per-row
  model replacing the `casos` + `personas_grupo` nesting. Key changes from the old
  model: `nombre_completo` (single field, no first/last split), `condiciones_medicas
  TEXT[]` (flat array, no child table), `fuente` (`manual` | `bot_api`),
  `fuente_externa_id` + `fuente_externa_info` for bot API linkage. Priority trigger
  recomputed from the row itself (no child-table joins). `historial_estado` and
  `comentarios_casos` gain a `damnificado_id` FK column (existing `caso_id` kept for
  backward compat; both may be NULL in the other). Old tables kept as a frozen
  archive — no DROP.
- **Data migration** (migration `20260625000010`) — `casos` → `damnificados`
  (idempotent, `nombre_completo = TRIM(primer_nombre || ' ' || primer_apellido)`),
  `personas_grupo` → individual `damnificados` rows (inherit parent location/situation,
  `numero_caso = NULL`). Backfills `damnificado_id` on `historial_estado` and
  `comentarios_casos`.
- **`buscar_damnificados(p_q TEXT)` RPC** (migration `20260625000011`,
  `SECURITY DEFINER`) — anon-accessible full-text search on `nombre_completo`,
  `cedula`, `numero_caso`. Returns only the fields needed for search cards (no PII
  like `telefono` or `direccion`). Required because RLS blocks anon `SELECT`
  on `damnificados` directly.
- **`obtener_damnificado_publico(UUID)` / `actualizar_damnificado_publico(UUID, JSONB)`
  RPCs** — anon-accessible read + whitelisted-field update for the victim self-update
  flow when arriving via a search-result link (`/actualizar?id=<uuid>`).
- **`damnificados_publicos(p_busqueda TEXT)` RPC** — coordinator dashboard public
  view (replaces `casos_publicos()`). Returns per-damnificado `historial` and
  `comentarios` sub-arrays.
- **`/api/buscar` route** (`GET ?q=&bot_page=`) — fans out in parallel to:
  (1) Supabase via `buscar_damnificados` RPC; (2) the external found-people bot API
  (`FOUND_PEOPLE_BOT_URL`, server-side only, `Authorization: Bearer EXTERNAL_API_SECRET`).
  Bot responses are cached in-memory per page (5-minute TTL). Bot results are
  cross-referenced against DB `fuente_externa_id` to mark records already registered.
  Bot persona fields `location` + `notes` are combined into the display `relevantInfo`
  string.
- **`BuscadorDamnificados` component** — debounced search input (400 ms, min 2 chars),
  AbortController for in-flight cancellation. Shows `ResultadoDB` cards (link to
  `/actualizar?id=<uuid>`) and `ResultadoBotCard` cards ("Registrar persona" → `/registro?bot_id=…`
  or "Ver registro" if already in DB). Always-visible "Registrar nueva persona" CTA.
- **`/resumen` page** — server component (`revalidate = 60`). Receives the stats and
  map data that previously lived on the landing page. Five accordion sections
  (Personas afectadas, Situación crítica, Refugio y vivienda, Alimentación y recursos,
  Salud) powered by a new lightweight `Acordeon` client component. Map below the
  accordions.
- **`RegistroSimplificado` component** — single-page form at `/registro` replacing
  the six-step wizard. Required fields: `nombre_completo` + `donde_esta` only.
  Optional expandable sections for Salud, Vivienda y recursos, and Notas. Reads
  `?bot_id`, `?nombre`, `?info` query params and pre-populates form + shows a banner
  when arriving from a bot search result. Submits via `enviarDamnificado()` to a new
  `damnificados` insert path in `/api/submit`.
- **New env vars** — `FOUND_PEOPLE_BOT_URL` (base URL, server-only) and
  `EXTERNAL_API_SECRET` (Bearer token for the bot API, server-only; never
  `NEXT_PUBLIC_`).

### Changed

- **Landing page (`/`)** — hero is now the `BuscadorDamnificados` widget. All stat
  cards, bar charts, and the map removed (moved to `/resumen`). Kept: atrapados
  alert banner, quick-stats strip (3 numbers + "Ver estadísticas completas →" link),
  share/QR section. Nav: "Desaparecidos" removed, "Resumen" added.
- **`/api/dashboard/cases`** and **`/api/dashboard/cases/[id]`** — query and update
  `damnificados` instead of `casos`. Historial inserts use `damnificado_id: id,
  caso_id: null`.
- **`/api/dashboard/public-cases`** — calls `damnificados_publicos` RPC.
- **Dashboard components** — `DashboardCasos` and `DashboardOperativo` updated to
  use `nombre_completo` (single field), flat `condiciones_medicas: string[]`, and
  `fuente` badge. "Grupo familiar" section removed everywhere. CSV export updated
  (added `fuente`, removed group-count columns).
- **`ActualizarForm`** — complete rewrite. Detects `?id=<uuid>` query param via
  `useSearchParams()` and auto-fetches the damnificado, skipping the cedula + case
  number lookup step. Edit form is now plain controlled inputs (no `PasoSituacion` /
  `PasoGrupo` dependencies). Supports both id-based updates (new damnificados flow)
  and the legacy cedula+numero_caso flow (existing casos). `/api/actualizar` gains a
  `GET ?id=` handler and an id-based `PATCH { id, updates }` path.
- **`/api/actualizar` route** — `GET ?id=<uuid>` fetches via
  `obtener_damnificado_publico`; `PATCH` accepts either `{ id, updates }` (new) or
  `{ cedula, numeroCaso, updates }` (legacy).

### Fixed

- **`historial_estado.caso_id` NOT NULL** — the column was not nullable, causing the
  `trg_dam_historial_inicial` trigger to fail with a constraint violation when
  inserting a damnificado row. Fixed by `ALTER TABLE historial_estado ALTER COLUMN
  caso_id DROP NOT NULL` (also applied to `comentarios_casos.caso_id`). Added to
  migration 000009; requires manual SQL execution on already-migrated instances.
- **Anon search returning zero results** — the buscar route was doing a direct
  `.from("damnificados").select(...)` which RLS silently blocked for anon users.
  Fixed by switching to the `buscar_damnificados` SECURITY DEFINER RPC.
- **Bot API field mapping** — route was referencing a `relevantInfo` field that
  doesn't exist in the API response. Corrected to use `location` + `notes` fields
  (matching the actual POST/GET schema) and combine them for display.

### Removed

- **`/desaparecidos` page** — now redirects 301 → `/` (proxy.ts). The lib file
  (`src/lib/desaparecidos.ts`) is kept but the page is effectively retired.
- **Multi-step registration wizard** (`RegistroWizard`, `PasoVictima`, `PasoGrupo`,
  `PasoReportero`, `PasoSituacion`, `PasoUbicacion`, `PasoResumen`, `BloqueMedico`)
  — replaced by `RegistroSimplificado`. Old components remain in the tree but are no
  longer rendered.

---

## 2026-06-26 — Collaborators docs + footer credits

### Added
- **`COLLABORATORS.md`** — root-level document listing all six collaborators with
  GitHub avatar images (80 px) and profile links in an HTML table.
- **`README.md` collaborators section** — `## Colaboradores` added above `## Contact`
  with a 60 px avatar grid (same HTML table pattern, renders on GitHub).
- **Footer collaborators panel** — right-side column in the landing page footer
  (`src/app/page.tsx`). Shows circular 40 px GitHub avatars in a flex row; each
  links to the collaborator's GitHub profile (`target="_blank" rel="noopener noreferrer"`).
  Footer layout changed from single-column to `flex-col sm:flex-row sm:justify-between`.

### Collaborators
`jesusareyesv` · `edwinvrgs` · `ohernandezdev` · `restropio-cmyk` · `rjchirinos` · `Vctorqui`

---

## 2026-06-25 — Dashboard: map view + data export

### Added
- **Map view (7.2)** — toggle between "Lista" y "Mapa". Leaflet map with
  CircleMarkers colored by priority (rojo=crítica, naranja=urgente, amarillo=media,
  verde=atendida, gris=cerrada). Sidebar shows cases without GPS coordinates.
  Reuses the existing `MapaDashboard` component, now typed with `CasoDetail`.
- **Data export (7.5)** — CSV and GeoJSON buttons above the case list. CSV
  includes all public fields. GeoJSON creates a FeatureCollection from cases with
  coordinates. Both exports respect current filters.
- **`lat`/`lng` in public RPC** — `casos_publicos()` now returns case coordinates
  so the map can display markers. New migration
  `20260625000006_casos_publicos_location.sql`.

### Changed
- `MapaDashboard` / `MapaDashboardLazy` now accept `CasoDetail[]` instead of
  `CasoDashboard[]`.
- `CasoDetail` type now requires `comentarios` (always present in data).

### Removed
- All coordinator auth code: login form, PII display, status actions, internal
  notes, logout route. The dashboard is fully public again.

## 2026-06-25 — Public dashboard + comments on cases

### Changed
- **`/dashboard` is now fully public** — removed all auth gates, coordinator access
  request and login surfaces. The private `DashboardOperativo` (PII + coordinator
  actions) is no longer served; replaced with the anonymous-friendly `DashboardCasos`.
- **`/dashboard/public`** redirects to `/dashboard`.

### Added
- **Case comments** — new `comentarios_casos` table (public INSERT + SELECT).
  `casos_publicos()` RPC includes `comentarios` in each case. `POST
  /api/dashboard/cases/[id]/comments` to create a comment (name required, contact
  optional). UI: collapsible on mobile, always expanded on desktop, with form
  and list of existing comments.
- **Server-side search by cédula** (in `casos_publicos(p_busqueda TEXT)`) —
  later reverted; the cédula-search overload was dropped and the RPC returned to
  a no-parameter signature. Searching by name/número de caso remains client-side.

### Fixed
- **PostgreSQL function overload conflict** — migration 20260625000002 created a
  second `casos_publicos(TEXT)` alongside the original `casos_publicos()`, causing
  "Could not choose the best candidate function". Fixed in
  20260625000003 which dropped the no-parameter overload, and in
  20260625000004 which restored it cleanly.
- **Mobile stats layout** — 2-column grid on mobile, smaller numbers.
- **Default selection** — no case is selected on page load; clicking the same
  card again toggles the detail closed.

---

## 2026-06-25 — Estructuras: foto opcional + CTA en el landing

### Added
- **Foto opcional en el reporte de estructuras** (Supabase Storage). Bucket
  público `estructuras-fotos` (≤3 MB, solo jpeg/png/webp, forzado a nivel de
  bucket); RLS: anon puede INSERT pero no update/delete, lectura pública.
  Columna `estructuras.foto_url`. La imagen se **comprime y se le quita el EXIF
  en el navegador** vía canvas (sin dependencias) — esto borra el GPS embebido
  por privacidad — y se sube con el cliente anon. El route handler solo acepta
  `foto_url` si apunta a nuestro bucket. Miniatura en la tarjeta (abre la foto
  completa) y vista previa con "quitar" en el formulario.
- **CTA "Mapa de daños"** destacado en el landing (`/`), además del enlace del
  header, para descubrir la superficie de estructuras.

---

## 2026-06-25 — Estructuras: public community-validated damage map

New **public surface** (`/estructuras`) for reporting and validating damage to
infrastructure — buildings, roads, services. Unlike `casos` (private, PII,
coordinator-only), structures are public information, so anon may read them. No
manual approval: the community self-moderates via 👍/👎 + abuse flags.

### Added
- **`supabase/estructuras.sql`** — additive, idempotent migration. Tables `estructuras`, `estructuras_votos`, `estructuras_flags`. RLS: anon SELECT (only live, non-hidden rows) + INSERT; votes/flags written exclusively through `SECURITY DEFINER` RPCs (`votar_estructura`, `reportar_abuso_estructura`) so anon never touches those tables directly and IP/phone hashes are never exposed.
- **Auto-moderation as generated columns** — `nivel_confianza` (`sin_verificar` / `confirmado` / `reportado`) and `auto_oculto` are `GENERATED ALWAYS … STORED` from the vote/flag counts. One source of truth, no recompute trigger. Thresholds mirrored in `src/lib/estructuras.ts` ↔ the SQL.
- **`/estructuras`** — public page: Leaflet map (severity-colored `CircleMarker`s) + category filters + cards with confidence chip, 👍/👎 voting, and 🚩 abuse reporting.
- **`/estructuras/reportar`** — RHF + Zod form (category, severity 1–3, structure status, location via GPS/tap-to-place map, source). Turnstile-verified, honeypot field. No personal data requested.
- **API routes** — `GET/POST /api/estructuras`, `POST /api/estructuras/[id]/voto`, `POST /api/estructuras/[id]/reporte`. Create is Turnstile-verified; vote/flag hash the IP/phone server-side (`src/lib/hash.ts`) and call the RPCs.
- **Anti-abuse "mini-usuario"** — flagging requires a phone, stored only as a salted hash (`ESTRUCTURAS_HASH_SALT`); one flag per phone, one vote per hashed IP. New shared `src/lib/turnstile.ts`.
- **Constants/schema** — `CATEGORIA_ESTRUCTURA`, `ESTADO_ESTRUCTURA`, `SEVERIDAD_ESTRUCTURA`, `NIVEL_CONFIANZA` in `src/lib/constants.ts` (slugs in sync with the SQL); `estructuraSchema` + `defaultEstructura` in `src/lib/schemas.ts`.
- **Landing nav** — "Mapa de daños" link added to the header.

### Notes
- Optional `ejecutar_retencion_estructuras()` for the existing retention cron (structures have no PII → hard-delete only).
- After applying the migration, regenerate `database.types.ts` to type the new tables/RPCs (currently `Database = any`, so queries compile untyped).

---

## 2026-06-25 — Trapped-under-rubble flag + enhanced stats & map

### Added
- **"Atrapado bajo escombros" toggle** — new field on `casos.atrapado_escombros` (boolean). Appears at the top of the Situación step as a high-visibility red toggle. Cases where this is true receive a +35 priority boost (the single highest-weighted factor), putting them first in any coordinator triage queue.
- **Cross-step GPS urgency warning** — if a user marks persons as trapped but has not provided GPS coordinates, a red inline warning on the Situación step instructs them to return to the Ubicación step and activate the GPS.
- **GPS instruction banner** — prominent amber banner added to the top of the Ubicación step, explaining why using the GPS button is critical in disaster zones.
- **Map filter** — filter buttons (Todos / Atrapados / Sin atrapados) above the public map. Sectors with trapped reports use red markers; critical-but-not-trapped use orange; default is teal.
- **"Atrapados" alert card** on the landing page — a full-width red panel that appears (and only appears) when at least one trapped report exists, showing the count and rescue context.
- **Demographic stats row** — second stats grid on the landing page: Niños en grupos · Adultos mayores · Con discapacidad · Heridos graves (sourced from the denormalized `num_*` counts and `severidad_lesion`).
- **Two new bar charts** — "Condiciones de salud reportadas" and "Equipos médicos necesarios" added to the "Panorama de necesidades" section, using distribution data from `condiciones_medicas`.
- **`estadisticas_publicas()` RPC** returns 7 new aggregate keys: `atrapados`, `ninos_afectados`, `ancianos_afectados`, `discapacidad_afectados`, `heridos_graves`, `condiciones_medicas_dist`, `equipos_medicos_dist`.
- **`mapa_agregado()` RPC** returns a new `atrapados BIGINT` column per sector cluster (rebuilt via `DROP + CREATE` since Postgres disallows return-type changes in `CREATE OR REPLACE`).
- **`obtener_caso_propio()` / `actualizar_caso()`** — `atrapado_escombros` is now readable and writable via the self-update flow (`/actualizar`).
- Fixed pre-existing bug in `ejecutar_retencion()`: removed `descripcion = NULL` reference to a column that does not exist on `casos`.

---

## [Release v0.1.0]

### Added
- `obtener_caso_propio` SQL RPC now returns the `personas` array (group members with full medical sub-objects, shaped to match `personaSchema`)
- `actualizar_caso` SQL RPC now accepts a `personas` key and replaces group members atomically (DELETE + re-INSERT loop with conditions)
- `actualizarSchema` gains a `grupo: grupoSchema` field so group members are part of the self-update form
- `ActualizarForm` pre-populates group cards from loaded case data and sends `personas` in the PATCH payload
- `<PasoGrupo />` rendered inside the edit phase of `/actualizar` — users can add, edit, and remove group members just like in the registration wizard

---

## 2026-06-25 — Pre-launch hardening + UX fixes

### Added
- **Abuse / spam protection** — Cloudflare Turnstile CAPTCHA on the last step of the registration wizard. All submissions now go through `POST /api/submit`, which verifies the token server-side before inserting into Supabase. CAPTCHA check is skipped automatically when `TURNSTILE_SECRET_KEY` is absent (dev mode). New env vars: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`.
- **Victim self-update** — `/actualizar` page backed by two `SECURITY DEFINER` RPCs (`obtener_caso_propio`, `actualizar_caso`). Capability-style auth: cédula + case number unlocks the record without requiring an account. Link on confirmation screen and on landing page hero.
- **Geocoding proxy** — `GET /api/geocode` server-side proxy adds required Nominatim `User-Agent` header and caches responses for 1 hour. `src/lib/geocoding.ts` now calls the proxy instead of Nominatim directly (ToS compliance, keeps provider URL out of the browser bundle).
- **Data retention** — `ejecutar_retencion()` SQL function anonymizes PII (name, cédula, phone) after 180 days and hard-deletes rows after 365. Triggered via `GET /api/cron/retention` (Bearer auth) on a weekly Vercel cron (Sunday 03:00). `anonimizado_en` column added to `casos`. New env var: `CRON_SECRET`. Vercel cron currently disabled (`vercel.json.demo`) until launch.
- **Observability** — `@sentry/nextjs` wired up (`sentry.{client,server,edge}.config.ts` + `instrumentation.ts` + `withSentryConfig` in `next.config.ts`). Enabled in production only. New env vars: `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`.
- **DB types placeholder** — `src/lib/supabase/database.types.ts` created; `<Database>` generic wired in all three Supabase clients. Replace with generated types via: `npx supabase login && npx supabase gen types typescript --project-id kukibbonbqqqyxvglqdn > src/lib/supabase/database.types.ts`
- **"Actualizar mi reporte" CTA** on the landing page hero section.
- **Footer email** (`jesusareyesv.ve@gmail.com`) so users can report issues.

### Changed
- **Group count fields removed from the registration form** — `num_ninos`, `num_adultos`, `num_ancianos`, `num_discapacidad` are no longer manual inputs. They are derived automatically from `personas[].fecha_nacimiento` via `grupoEtario()` in `calcularCuentasGrupo()`. Live composition summary shown in `PasoGrupo`; same calculation shown in `PasoResumen`.
- **`ActualizarForm` rewritten** to reuse the same registration form primitives (`FormProvider`, `PasoSituacion`, `TextField` from `fields.tsx`) instead of custom plain-HTML inputs. `actualizarSchema` wraps `situacionSchema` so `PasoSituacion` works directly via `useFormContext`.
- Submission path (`src/lib/submit.ts`) now calls `POST /api/submit` when online instead of inserting into Supabase directly from the browser.

---

## 2026-06-25 — Foundation (initial build)

### Added
- **Project docs** — `docs/REQUIREMENTS.md` (functional spec), `docs/TECH_STACK.md` (technical plan), `docs/plans/STATUS.md` (living roadmap).
- **Stack** — Next.js 16 (App Router, Turbopack, `src/`), React 19, TypeScript, Tailwind v4 (CSS-first config, no `tailwind.config`), Supabase (`@supabase/ssr` + `@supabase/supabase-js`), React Hook Form + Zod v4, react-leaflet v5 + OpenStreetMap, `qrcode` (server-rendered SVG), ESLint 9 flat config.
- **Database schema** (`supabase/schema.sql`) — tables `casos`, `personas_grupo`, `condiciones_medicas`, `historial_estado`, `solicitudes_coordinador`; RLS (anon: INSERT only, authenticated: full); priority score via `BEFORE` trigger; public `SECURITY DEFINER` RPCs: `estadisticas_publicas()`, `mapa_agregado()`, `existe_cedula()`.
- **Three Supabase clients** in `src/lib/supabase/`: `client.ts` (browser, anon inserts), `server.ts` (cookie-based SSR, future auth), `public.ts` (cookieless, ISR-cached public reads).
- **Constants** (`src/lib/constants.ts`) — canonical option sets (Spanish slugs) kept in sync with `schema.sql` enum values.
- **Venezuela geo data** (`src/data/venezuela.ts`) — estado → municipio dataset (24 estados, 335 municipios).
- **Helpers** — `src/lib/age.ts` (`calcularEdad`, `grupoEtario`), `src/lib/geocoding.ts` (Nominatim forward + reverse), `src/lib/case.ts` (case number generator `VEN-YYYY-XXXXXXXX`).
- **Zod schemas** (`src/lib/schemas.ts`) — `victimaSchema`, `ubicacionSchema`, `situacionSchema`, `personaSchema`/`grupoSchema`, `registroSchema`; shared between client and server.
- **Offline support (Phase 1)** — `src/lib/draft.ts` (localStorage autosave of in-progress form), `src/lib/submit.ts` (pending-submission queue flushed on the `online` event).
- **Public landing page** (`/`) — hero + CTA, counters, aggregated Leaflet map (coordinates coarsened to ~1 km), hand-rolled bar charts (housing / food days / needs), share section (copy link, Web Share API, server-rendered QR). ISR `revalidate = 60`.
- **Registration wizard** (`/registro`) — 6-step wizard: reporter → primary victim → location → situation → group → review/confirm. Accessible field primitives (44 px tap targets, Spanish errors). Conditional injury + chronic-condition sub-forms. Location via GPS, geocoding, and map tap. Cédula soft-duplicate check. Confirmation screen with case number + QR.
- **`CLAUDE.md`** — AI assistant guidance file for the repo (architecture notes, conventions, deviations from the tech stack doc).
