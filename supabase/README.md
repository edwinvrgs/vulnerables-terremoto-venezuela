# Supabase setup

This folder holds the database definition for the platform.

## Apply the schema

1. Open your project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** → **New query**.
3. Paste the entire contents of [`schema.sql`](./schema.sql) and click **Run**.

`schema.sql` is idempotent — safe to re-run after edits. It creates the tables,
indexes, the priority-score triggers, Row-Level Security policies, and the two
public aggregate functions used by the landing page.

## What gets created

| Object | Purpose |
|---|---|
| `casos` | One row per household/submission (primary victim inline) |
| `personas_grupo` | Additional group members (cascade-deleted with the caso) |
| `condiciones_medicas` | Chronic-condition sub-form; attaches to a caso **or** a group member (never both) |
| `historial_estado` | Coordinator status audit log (initial row auto-created) |
| `solicitudes_coordinador` | Coordinator access requests (approved manually) |
| `estadisticas_publicas()` | Zero-PII headline counters + chart distributions (granted to `anon`) |
| `mapa_agregado()` | Map points aggregated by sector, coordinates coarsened to ~1 km (granted to `anon`) |

## Security model (RLS)

- **Anonymous** visitors can `INSERT` a submission (`casos` + `personas_grupo` +
  `condiciones_medicas`) but can **never** `SELECT` victim rows.
- The public landing page reads **only** the two aggregate functions above —
  it never touches raw rows.
- **Authenticated coordinators** can read and update everything. Approve a
  coordinator by inviting them under **Authentication → Users** in the dashboard.

## Regenerate TypeScript types (optional but recommended)

After applying the schema, generate typed DB definitions and wire the `<Database>`
generic into the Supabase clients in `src/lib/supabase/`:

```bash
npx supabase gen types typescript --project-id <your-project-ref> > src/lib/supabase/database.types.ts
```
