/**
 * Cloudflare Turnstile server-side verification.
 *
 * Mirrors the check inlined in /api/submit so the structures endpoints share
 * the same bot protection. When TURNSTILE_SECRET_KEY is unset (local dev) the
 * caller is expected to skip verification — see `turnstileEnabled`.
 */
export const turnstileEnabled = Boolean(process.env.TURNSTILE_SECRET_KEY);

export async function verifyTurnstile(
  token: string,
  ip?: string,
): Promise<boolean> {
  const body = new URLSearchParams({
    secret: process.env.TURNSTILE_SECRET_KEY ?? "",
    response: token,
  });
  if (ip) body.set("remoteip", ip);

  const resp = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
  );
  const data = (await resp.json()) as { success: boolean };
  return data.success;
}
