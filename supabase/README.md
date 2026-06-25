# Supabase setup

This folder holds the database definition for the platform.

## Apply the schema

1. Open your project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** → **New query**.
3. Paste the entire contents of [`schema.sql`](./schema.sql) and click **Run**.

`schema.sql` is idempotent — safe to re-run after edits. It creates the tables,
indexes, the priority-score triggers, Row-Level Security policies, and the two
public aggregate functions used by the landing page.

4. (Optional) For the **Estructuras** feature (public damage map), repeat with
   [`estructuras.sql`](./estructuras.sql). It is additive and idempotent — it
   does not touch `casos` or anything in `schema.sql`. After running it,
   regenerate `database.types.ts` (see below) so the new tables/RPCs are typed.

## What gets created

| Object | Purpose |
|---|---|
| `casos` | One row per household/submission (primary victim inline) |
| `personas_grupo` | Additional group members (cascade-deleted with the caso) |
| `condiciones_medicas` | Chronic-condition sub-form; attaches to a caso **or** a group member (never both) |
| `historial_estado` | Coordinator status audit log (initial row auto-created) |
| `solicitudes_coordinador` | Coordinator access requests (approved manually) |
| `coordinadores_aprobados` | Approved coordinator registry used by dashboard RLS |
| `es_coordinador_aprobado()` | Boolean helper used by RLS and dashboard routes |
| `estadisticas_publicas()` | Zero-PII headline counters + chart distributions (granted to `anon`) |
| `mapa_agregado()` | Map points aggregated by sector, coordinates coarsened to ~1 km (granted to `anon`) |

### From `estructuras.sql` (optional — public damage map)

| Object | Purpose |
|---|---|
| `estructuras` | Public reports of damaged infrastructure (no PII). `nivel_confianza` / `auto_oculto` are generated from vote/flag counts |
| `estructuras_votos` | One 👍/👎 vote per hashed IP per structure |
| `estructuras_flags` | Abuse flags; one per hashed phone per structure |
| `votar_estructura()` | `SECURITY DEFINER` — upsert a vote and recompute counts (granted to `anon`) |
| `reportar_abuso_estructura()` | `SECURITY DEFINER` — record an abuse flag (granted to `anon`) |
| `ejecutar_retencion_estructuras()` | Hard-delete structures older than 365 days (for the retention cron) |

Unlike `casos`, **anon may SELECT `estructuras`** (only live, non-hidden rows) —
damage info is public. Anon never touches the votes/flags tables directly; those
go through the two `SECURITY DEFINER` RPCs so IP/phone hashes stay private.

## Security model (RLS)

- **Anonymous** visitors can `INSERT` a submission (`casos` + `personas_grupo` +
  `condiciones_medicas`) but can **never** `SELECT` victim rows.
- The public landing page reads **only** the two aggregate functions above —
  it never touches raw rows.
- **Approved coordinators** can read and update victim rows. Authentication
  alone is not enough: the user must also have an active row in
  `coordinadores_aprobados`.

## Approve a coordinator

1. Review the row in `solicitudes_coordinador`.
2. Invite or confirm the user under **Authentication → Users**.
3. Insert a row in `coordinadores_aprobados` with the approved email. Add
   `user_id` when available; matching by email also works for v1.

## Regenerate TypeScript types (optional but recommended)

After applying the schema, generate typed DB definitions and wire the `<Database>`
generic into the Supabase clients in `src/lib/supabase/`:

```bash
npx supabase gen types typescript --project-id <your-project-ref> > src/lib/supabase/database.types.ts
```
