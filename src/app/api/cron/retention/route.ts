import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Data retention cron job.
 *
 * Anonymize casos older than 180 days; purge casos older than 365 days.
 * Triggered by Vercel Cron (see vercel.json). The CRON_SECRET header
 * prevents unauthorized invocations.
 */
export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization");
  if (secret !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createPublicClient();

  const { data, error } = await supabase.rpc("ejecutar_retencion");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, resultado: data });
}
