# Contributing

Thanks for helping improve Vulnerables Terremoto Venezuela. This project handles disaster-relief information, so contributions should optimize for safety, privacy, accessibility, and operational reliability.

## Before you start

- Read `README.md` for setup and architecture notes.
- Read `docs/REQUIREMENTS.md` before changing product behavior.
- Check existing issues and pull requests to avoid duplicate work.
- Do not commit real victim, volunteer, coordinator, API, Supabase, Sentry, or Turnstile secrets/data.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Apply `supabase/schema.sql` in a development Supabase project if your change needs database-backed flows. See `supabase/README.md` for details.

## Development standards

- Keep Spanish as the domain language for database tables, columns, enums, and user-facing disaster-relief concepts.
- Keep public surfaces free of personally identifiable information unless a maintainer explicitly approves a feature that is designed to publish reviewed/confirmed public information.
- Never use service-role keys in client/browser code.
- Keep RLS and SECURITY DEFINER RPCs intentional and easy to audit.
- Prefer small, focused pull requests with a clear explanation of the user impact.
- Maintain accessibility: semantic HTML, keyboard support, labels, visible focus states, and mobile-first layouts.

## Validation checklist

Run the smallest relevant checks before opening a PR, ideally all of these:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

If you change database behavior, include the SQL migration/schema impact and how you tested it.

## Pull request expectations

A good PR includes:

- What changed and why.
- Screenshots or short recordings for UI changes.
- Validation commands run locally.
- Any environment variables, database changes, or deployment steps required.
- Privacy/security considerations for any change that touches personal data.

## Responsible data handling

This project can involve sensitive disaster-relief data. When in doubt, do not expose raw data publicly, do not add logs with PII, and ask a maintainer before broadening access.
