import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Cookieless Supabase client for PUBLIC, unauthenticated reads (the landing
 * page aggregate RPCs). Because it never touches `cookies()`, pages using it
 * can stay statically cached / ISR — which shields the database from the burst
 * read traffic expected after media coverage (write path stays prioritized).
 *
 * Only ever use this for data that is safe for anyone to read.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
}
