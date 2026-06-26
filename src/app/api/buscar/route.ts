import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export type ResultadoBusqueda = {
  id: string;
  numero_caso: string | null;
  nombre_completo: string;
  cedula: string | null;
  donde_esta: string | null;
  estado: string | null;
  municipio: string | null;
  estado_caso: string;
  prioridad: number;
  fuente_registro: "db";
  fuente_externa_id: string | null;
  created_at: string;
};

export type ResultadoBot = {
  id: string;
  fullName: string;
  relevantInfo: string;   // built from location + notes
  sourceUrl: string | null;
  status: string | null;
  fuente_registro: "bot";
  ya_registrado: boolean;
  damnificado_id: string | null;
};

export type BuscarResponse = {
  db: ResultadoBusqueda[];
  bot: ResultadoBot[];
  bot_pagination: { page: number; pageSize: number; total: number; totalPages: number } | null;
  db_error?: string;
};

// Simple in-memory page cache for bot API results (5-minute TTL per page)
type BotCache = { data: BotPagePayload; ts: number };
type BotPagePayload = {
  data: BotPersona[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};
type BotPersona = {
  id: string;
  fullName: string;
  location: string;
  sourceUrl: string | null;
  notes: string | null;
  status: string | null;
};
const botCache = new Map<number, BotCache>();
const BOT_TTL_MS = 5 * 60 * 1000;

async function fetchBotPage(page: number): Promise<BotPagePayload | null> {
  const cached = botCache.get(page);
  if (cached && Date.now() - cached.ts < BOT_TTL_MS) return cached.data;

  const botUrl = process.env.FOUND_PEOPLE_BOT_API_URL;
  const botSecret = process.env.FOUND_PEOPLE_BOT_API_SECRET;
  if (!botUrl || !botSecret) return null;

  try {
    const resp = await fetch(
      `${botUrl}/api/v1/found-people?page=${page}&pageSize=10`,
      {
        headers: { Authorization: `Bearer ${botSecret}` },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!resp.ok) {console.log(resp);return null;}
    const payload = (await resp.json()) as BotPagePayload;
    botCache.set(page, { data: payload, ts: Date.now() });
    return payload;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = (searchParams.get("q") ?? "").trim();
  const botPage = parseInt(searchParams.get("bot_page") ?? "1", 10) || 1;

  if (q.length < 2) {
    return NextResponse.json<BuscarResponse>({ db: [], bot: [], bot_pagination: null });
  }

  const supabase = createPublicClient();

  // Fan out: Supabase RPC (SECURITY DEFINER, anon-safe) + bot API in parallel
  const [rpcResult, botResult] = await Promise.all([
    supabase.rpc("buscar_damnificados", { p_q: q }),
    fetchBotPage(botPage),
  ]);

  if (rpcResult.error) {
    console.error("[buscar] RPC error:", rpcResult.error.message);
  }

  const dbRows: ResultadoBusqueda[] = ((rpcResult.data as Record<string, unknown>[] | null) ?? []).map(
    (r) => ({
      id: r.id as string,
      numero_caso: (r.numero_caso as string | null) ?? null,
      nombre_completo: r.nombre_completo as string,
      cedula: (r.cedula as string | null) ?? null,
      donde_esta: (r.donde_esta as string | null) ?? null,
      estado: (r.estado as string | null) ?? null,
      municipio: (r.municipio as string | null) ?? null,
      estado_caso: r.estado_caso as string,
      prioridad: r.prioridad as number,
      fuente_registro: "db" as const,
      fuente_externa_id: (r.fuente_externa_id as string | null) ?? null,
      created_at: r.created_at as string,
    }),
  );

  // Build a set of bot IDs already in our DB so we can mark them
  const registeredBotIds = new Set(
    dbRows.map((r) => r.fuente_externa_id).filter(Boolean),
  );

  let botRows: ResultadoBot[] = [];
  let botPagination = null;

  if (botResult) {
    const qNorm = q.toLowerCase();
    // Filter bot results by name match (until the bot API adds a search param)
    const matched = botResult.data.filter(
      (p) => p.fullName.toLowerCase().includes(qNorm),
    );
    botRows = matched.map((p) => {
      const yaRegistrado = registeredBotIds.has(p.id);
      const dbMatch = yaRegistrado ? dbRows.find((d) => d.fuente_externa_id === p.id) : null;
      // Build a human-readable info string from location + optional notes
      const relevantInfo = [p.location, p.notes].filter(Boolean).join(" · ");
      return {
        id: p.id,
        fullName: p.fullName,
        relevantInfo,
        sourceUrl: p.sourceUrl,
        status: p.status,
        fuente_registro: "bot" as const,
        ya_registrado: yaRegistrado,
        damnificado_id: dbMatch?.id ?? null,
      };
    });
    botPagination = botResult.pagination;
  }

  return NextResponse.json<BuscarResponse>({
    db: dbRows,
    bot: botRows,
    bot_pagination: botPagination,
    ...(rpcResult.error ? { db_error: rpcResult.error.message } : {}),
  });
}
