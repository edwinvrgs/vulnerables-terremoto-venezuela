/**
 * Human-readable case reference, generated entirely client-side so there is no
 * Supabase round-trip and no race condition. Format: VEN-YYYY-XXXXXXXX.
 * Example: VEN-2026-A3F2B1C4
 */
export function generarNumeroCaso(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `VEN-${year}-${suffix}`;
}
