import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * Anti-abuse identity hashing for the structures feature. Server-side only.
 *
 * We NEVER store a raw IP or phone number. They are salted-hashed here (in the
 * Next route handler) and only the hash crosses into Postgres, where it acts as
 * a one-vote-per-device / one-flag-per-phone key. The phone hash is the
 * "mini-usuario" anti-bot signal described in the product docs: cheap for a
 * real person, annoying for a bot farm, and not PII.
 *
 * Set ESTRUCTURAS_HASH_SALT in the environment so hashes can't be reversed via
 * a rainbow table of known phone numbers. Falls back to a constant in dev.
 */
const SALT = process.env.ESTRUCTURAS_HASH_SALT ?? "ayudasismo-dev-salt";

function sha256(value: string): string {
  return createHash("sha256").update(`${SALT}:${value}`).digest("hex");
}

/** Best-effort client IP from the usual proxy headers (Vercel / Cloudflare). */
export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "0.0.0.0"
  );
}

export function hashIp(req: NextRequest): string {
  return sha256(`ip:${getClientIp(req)}`);
}

/** Normalize a phone to 7–15 digits, or null if it doesn't look like one. */
export function normalizePhone(raw: string | undefined | null): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 ? digits : null;
}

/** Hash of a normalized phone, or null if the phone is invalid. */
export function hashPhone(raw: string | undefined | null): string | null {
  const phone = normalizePhone(raw);
  return phone ? sha256(`tel:${phone}`) : null;
}
