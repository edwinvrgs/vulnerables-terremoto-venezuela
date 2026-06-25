# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status: pre-implementation

This repo currently contains **only specifications** — no application code has been scaffolded yet. The two source-of-truth documents are:

- `docs/REQUIREMENTS.md` — functional spec (v0.5), all features and field-level form definitions. Functional requirements are considered resolved.
- `docs/TECH_STACK.md` — technical decisions (v0.1): full DB schema, RLS policies, priority-score triggers, auth flow, offline strategy.

When implementing, treat these docs as authoritative. If a code decision contradicts them, reconcile with the docs (or update the docs) rather than silently diverging.

## What this is

A mobile-first PWA to coordinate earthquake disaster relief in Venezuela. Three surfaces:

| Route | Audience | Auth |
|---|---|---|
| `/` | Public | None — landing page, **zero PII**, aggregate stats/maps only |
| `/registro` | Victims / volunteers | None — registration form, offline-capable |
| `/dashboard` | Aid coordinators | Supabase Auth (admin-approved) |
| `/api/*` | — | Thin Next.js route handlers over Supabase |

## Planned stack

Next.js 14 (App Router) + TypeScript + Tailwind · Supabase (Postgres + Auth + Storage) · React Hook Form + Zod · react-leaflet + OpenStreetMap (no API key). Hosted on Vercel + Supabase free tiers. Target: deployable MVP in under 4 hours.

## Commands

The Next.js app does **not exist yet**. First implementation step is scaffolding per `docs/TECH_STACK.md` → "Deployment Checklist":

```bash
npx create-next-app@latest   # TypeScript + Tailwind + App Router
```

Once scaffolded, the standard Next.js scripts apply (`npm run dev` / `build` / `lint`). The DB schema, RLS policies, and triggers are raw SQL meant to be run in the Supabase SQL editor — not in a migration framework yet.

## Architecture notes that span multiple files

**Spanish is the domain language.** DB tables, columns, and enum string values are all Spanish (`casos`, `personas_grupo`, `condiciones_medicas`, status `'pendiente' | 'asignado' | 'en_camino' | 'atendido' | 'cerrado' | 'duplicado'`, housing `'destruida' | 'dano_grave' | ...`). Keep new identifiers and enum values consistent with the existing schema; do not anglicize. UI copy is Spanish.

**Data model ownership.** `casos` is one row per household/submission and holds the primary victim inline (its own injury fields). `personas_grupo` holds additional group members (cascade-deleted with the caso). `condiciones_medicas` attaches to **exactly one** of a caso OR a persona_grupo — enforced by the `one_owner` CHECK constraint. Don't add a medical row pointing at both.

**Priority score is computed in two stages by two DB triggers**, not in app code:
1. `BEFORE INSERT/UPDATE on casos` (`calcular_prioridad`) scores injury severity, days of food, housing condition, water.
2. A second trigger on `condiciones_medicas` adds the critical-condition boost (dialysis/cancer/cardiac) and medication-days urgency *after* the medical sub-record is inserted.
The final score lives in `casos.prioridad` (0–100). If you change scoring weights, both triggers and `REQUIREMENTS.md §7.4` must stay in sync.

**RLS is the security boundary.** Public/anon can `INSERT` into `casos` (victims submit without an account) but cannot `SELECT`. Only authenticated coordinators can `SELECT`/`UPDATE`. Never expose cedula or phone numbers in URLs, logs, or the public landing page.

**Case numbers are generated client-side** (`VEN-<year>-<8 hex>` via `crypto.randomUUID()`) — no server round-trip, no sequence, no race. Don't move this to a DB sequence.

**Offline strategy is Phase 1 only:** localStorage draft auto-saved on change; on offline submit, queue in `pending_submissions[]` and flush on the `online` window event. No service worker / IndexedDB yet (Phase 2).

**Coordinator auth has no custom code:** access requests land in `solicitudes_coordinador`, the super-admin approves via the Supabase dashboard (magic-link invite), and Next.js middleware protects `/dashboard/*`.

## Out of scope for v1 — do not build unless asked

Photo/damage uploads (deferred to v2 — schema/form already capture housing condition + damage %), WhatsApp/SMS confirmations, multilingual support (Spanish only for now), regional access control for coordinators, donation/payment, native apps, GeoJSON export, anonymized public export. These are tracked in `REQUIREMENTS.md §9` and `TECH_STACK.md` "Open for Phase 2".
