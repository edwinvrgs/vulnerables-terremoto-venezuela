import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client for use in the browser (Client Components).
 *
 * Only the public anon key is exposed here — Row-Level Security on the
 * database is what actually protects victim data. The anon role can INSERT
 * into `casos` (victims submit without an account) but cannot SELECT it.
 *
 * Types: once the SQL in `supabase/` is applied, generate DB types with
 *   npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts
 * and pass `<Database>` as the generic to get typed queries.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
