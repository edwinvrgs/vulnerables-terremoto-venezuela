import { NextResponse } from "next/server";
import type { CasoPublico } from "@/lib/dashboard";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createPublicClient();

  const { data, error } = await supabase.rpc("casos_publicos");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ casos: (data ?? []) as CasoPublico[] });
}
