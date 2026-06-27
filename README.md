# Vulnerables Terremoto Venezuela

[![CI](https://github.com/jesusareyesv/vulnerables-terremoto-venezuela/actions/workflows/ci.yml/badge.svg)](https://github.com/jesusareyesv/vulnerables-terremoto-venezuela/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Mobile-first web app for earthquake disaster-relief coordination in Venezuela. It helps affected people, volunteers, and coordinators report needs, review cases, publish aggregated public information, and keep sensitive data away from public surfaces by default.

> **Safety principle:** collect only what is needed, expose only what has been intentionally reviewed, and never put service-role credentials or raw personal data in public/client code.

**Live:** deployed on Vercel · backed by Supabase (`kukibbonbqqqyxvglqdn`)

---

## What the project does

- Lets affected people submit disaster-relief reports from a mobile-friendly form.
- Supports offline draft saving and queued submission retry when the browser comes back online.
- Shows public aggregate information without exposing raw victim/coordinator data.
- Provides coordinator workflows for triage and follow-up.
- Includes public reporting flows for damaged structures and missing people.
- Uses Supabase RLS and SECURITY DEFINER RPCs to keep data access explicit and auditable.

---

## Main routes

| Route | Audience | Auth | Purpose |
| --- | --- | --- | --- |
| `/` | Public | None | Landing page with public aggregate information |
| `/registro` | Affected people / volunteers | None | Multi-step relief report form |
| `/actualizar` | People who already reported | Cédula + case number capability | Self-update an existing case |
| `/dashboard` | Coordinators | Public access request + approved login | Coordinator triage entry point |
| `/dashboard/public` | Coordinators / public operators | Depends on flow | Public dashboard surface |
| `/estructuras` | Public | None | Browse reported structures/buildings |
| `/estructuras/reportar` | Public | None | Report an affected structure |
| `/desaparecidos` | Public | None | Missing/found people search surface |
| `/resumen` | Public | None | Summary view |

---

## Stack

- **Next.js 16** App Router + React 19 + TypeScript
- **Tailwind CSS v4**
- **Supabase** (`@supabase/ssr`, `@supabase/supabase-js`, RLS, RPCs)
- React Hook Form + Zod v4
- React Leaflet + OpenStreetMap
- Cloudflare Turnstile
- Sentry
- ESLint 9 flat config

---

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill the values in `.env.local`:

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Public Supabase publishable/anon key |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public site URL; use `http://localhost:3000` locally |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No | Cloudflare Turnstile site key; omit locally to skip CAPTCHA |
| `TURNSTILE_SECRET_KEY` | No | Cloudflare Turnstile secret key |
| `NEXT_PUBLIC_SENTRY_DSN` | No | Sentry DSN; only active when configured |
| `SENTRY_ORG` | No | Sentry organization slug |
| `SENTRY_PROJECT` | No | Sentry project slug |
| `SENTRY_AUTH_TOKEN` | No | Sentry auth token for source maps |
| `CRON_SECRET` | No | Bearer token for `/api/cron/*` routes |
| `ESTRUCTURAS_HASH_SALT` | Production recommended | Salt for anti-abuse hashes in the structures flow |

Do **not** put `service_role` keys, real personal data, or production secrets in client-visible `NEXT_PUBLIC_*` variables.

### 3. Set up Supabase

Apply `supabase/schema.sql` in the Supabase SQL Editor for a development project. The schema is designed to be idempotent. See [`supabase/README.md`](supabase/README.md) for database setup notes.

### 4. Run locally

```bash
npm run dev
```

Open <http://localhost:3000>.

---

## Useful commands

```bash
npm run dev       # Start the development server
npm run lint      # Run ESLint
npx tsc --noEmit  # Typecheck only
npm run build     # Production build
npm run start     # Serve the production build
```

---

## Project structure

```text
src/
  app/                 # Next.js routes and API endpoints
  components/          # Reusable UI and feature components
  data/                # Static domain datasets
  lib/                 # Shared domain logic, schemas, Supabase clients
supabase/
  schema.sql           # Database schema, RLS, triggers, RPCs
  estructuras.sql      # Structures feature SQL
  seed_estructuras.sql # Optional seed data for structures
docs/
  REQUIREMENTS.md      # Functional requirements and product decisions
  TECH_STACK.md        # Original technical plan
  plans/               # Status and changelog notes
```

---

## Architecture notes

- **Spanish is the domain language.** Database tables, columns, enum values, and core user-facing concepts use Spanish names.
- **Public pages should not expose raw sensitive data by default.** Aggregated and reviewed data is preferred for public surfaces.
- **Supabase clients are intentionally separated.** Browser/client code uses public keys only. Service-role keys must stay server-side and should not be used unless absolutely necessary.
- **RLS is part of the product boundary.** If you change RLS policies or SECURITY DEFINER RPCs, document the impact in the PR.
- **Capability-style self-update** uses cédula + case number for affected people to update their own report.
- **Offline support matters.** Registration flows should remain mobile-first and resilient to unstable connectivity.
- **Geocoding is proxied server-side** to satisfy provider requirements and avoid leaking implementation details into the browser bundle.

---

## Generating Supabase types

Replace the placeholder types whenever the schema changes:

```bash
npx supabase login
npx supabase gen types typescript --project-id kukibbonbqqqyxvglqdn \
  > src/lib/supabase/database.types.ts
```

---

## Contributing

Contributions are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request.

Before submitting, run:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

For security or privacy issues, do **not** open a public issue. Follow [`SECURITY.md`](SECURITY.md).

---

## Code of conduct

This project is intended to help people affected by a disaster. Contributors are expected to communicate respectfully and protect the dignity and privacy of affected communities. See [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

---

## License

This project is proposed under the [MIT License](LICENSE). Maintainers should confirm the license before accepting external contributions at scale.

---

## Collaborators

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

Questions: [jesusareyesv.ve@gmail.com](mailto:jesusareyesv.ve@gmail.com)
