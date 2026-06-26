"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { BuscarResponse } from "@/app/api/buscar/route";
import { ResultadoDB, ResultadoBotCard } from "./ResultadoPersona";

const DEBOUNCE_MS = 400;

export default function BuscadorDamnificados() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<BuscarResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const buscar = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResult(null);
      setError("");
      return;
    }

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError("");

    try {
      const resp = await fetch(
        `/api/buscar?q=${encodeURIComponent(q)}`,
        { signal: abortRef.current.signal },
      );
      if (!resp.ok) throw new Error("Error al buscar");
      const data = (await resp.json()) as BuscarResponse;
      setResult(data);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError("No se pudo realizar la búsqueda. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void buscar(query), DEBOUNCE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, buscar]);

  const hasResults =
    result && (result.db.length > 0 || result.bot.length > 0);
  const searched = query.length >= 2;

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* Search input */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
          <svg
            className="h-5 w-5 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nombre o cédula…"
          className="w-full rounded-2xl border border-slate-300 bg-white py-4 pl-12 pr-5 text-base shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none"
          aria-label="Buscar damnificado por nombre o cédula"
          autoComplete="off"
          autoFocus
        />
        {loading && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-4">
            <svg
              className="h-5 w-5 animate-spin text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        )}
      </div>

      {/* Results */}
      {searched && (
        <div className="mt-4 space-y-3">
          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
          )}

          {result?.db_error && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              Error en la base de datos: {result.db_error}
            </p>
          )}

          {!loading && !error && !hasResults && (
            <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
              No se encontraron resultados para <strong>&ldquo;{query}&rdquo;</strong>.
            </p>
          )}

          {result?.db.map((r) => <ResultadoDB key={r.id} resultado={r} />)}

          {result?.bot.length && result.bot.length > 0 ? (
            <>
              <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Personas localizadas en hospitales y refugios
              </p>
              {result.bot.map((r) => (
                <ResultadoBotCard key={r.id} resultado={r} />
              ))}
            </>
          ) : null}
        </div>
      )}

      {/* Always-visible CTA */}
      <div className="mt-6 text-center">
        <Link
          href="/registro"
          className="inline-flex items-center gap-2 rounded-xl border-2 border-brand-200 bg-white px-5 py-3 text-sm font-semibold text-brand-700 hover:border-brand-400 hover:bg-brand-50"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Registrar nueva persona
        </Link>
      </div>
    </div>
  );
}
