import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

/**
 * Supabase client for use on the server (Server Components, Route Handlers,
 * Server Actions). In Next.js 16 `cookies()` is async, so this factory is async.
 *
 * The landing page reads ONLY aggregate, zero-PII data via SECURITY DEFINER
 * RPCs (estadisticas_publicas / mapa_agregado) — it never selects `casos`
 * rows directly, which RLS forbids for the anon role.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          // Called from a Server Component, where cookies are read-only.
          // The session refresh in proxy.ts handles writing them; ignore here.
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // no-op in read-only Server Component context
          }
        },
      },
    },
  );
}
