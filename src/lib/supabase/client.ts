import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/**
 * Supabase client for use in the browser (Client Components).
 *
 * Only the public anon key is exposed here — Row-Level Security on the
 * database is what actually protects victim data. The anon role can INSERT
 * into `casos` (victims submit without an account) but cannot SELECT it.
 *
 * To get fully typed queries, replace database.types.ts with the output of:
 *   npx supabase gen types typescript --project-id kukibbonbqqqyxvglqdn
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
