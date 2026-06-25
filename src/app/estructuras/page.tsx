"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import MapaEstructurasLazy from "@/components/estructuras/MapaEstructurasLazy";
import { EstructuraCard } from "@/components/estructuras/EstructuraCard";
import { CATEGORIA_ESTRUCTURA } from "@/lib/constants";
import { listarEstructuras, type Estructura } from "@/lib/estructuras";
import {
  CATEGORY_ICON,
  IconAlert,
  IconArrowLeft,
  IconPin,
  IconSearch,
  IconX,
} from "@/components/estructuras/icons";

// Filtro de gravedad mínima. "Leve+" se omite porque equivaldría a "Todas".
const SEVERIDADES = [
  { value: 0, label: "Todas" },
  { value: 2, label: "Moderado+" },
  { value: 3, label: "Graves" },
];

function CardSkeleton() {
  return (
    <div className="animate-pulse border-l-2 border-l-transparent px-4 py-3.5">
      <div className="flex items-center gap-2">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="h-3 w-12 rounded bg-slate-100" />
      </div>
      <div className="mt-2 h-4 w-3/4 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-full rounded bg-slate-100" />
      <div className="mt-3 flex gap-2">
        <div className="h-8 w-12 rounded-md bg-slate-100" />
        <div className="h-8 w-12 rounded-md bg-slate-100" />
      </div>
    </div>
  );
}

export default function EstructurasPage() {
  const [estructuras, setEstructuras] = useState<Estructura[]>([]);
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">("cargando");
  const [categoria, setCategoria] = useState<string>("");
  const [severidadMin, setSeveridadMin] = useState<number>(0);
  const [busqueda, setBusqueda] = useState<string>("");
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [vista, setVista] = useState<"lista" | "mapa">("lista"); // solo móvil
  const listRef = useRef<HTMLDivElement>(null);

  function cargar() {
    setEstado("cargando");
    listarEstructuras()
      .then((d) => {
        setEstructuras(d);
        setEstado("listo");
      })
      .catch(() => setEstado("error"));
  }

  useEffect(() => {
    let activo = true;
    listarEstructuras()
      .then((data) => {
        if (activo) {
          setEstructuras(data);
          setEstado("listo");
        }
      })
      .catch(() => activo && setEstado("error"));
    return () => {
      activo = false;
    };
  }, []);

  const conteoCategoria = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of estructuras) m[e.categoria] = (m[e.categoria] ?? 0) + 1;
    return m;
  }, [estructuras]);

  // Orden ESTABLE (gravedad ↓, luego más reciente). No se reordena al seleccionar.
  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return estructuras
      .filter((e) => {
        if (categoria && e.categoria !== categoria) return false;
        if (severidadMin && e.severidad < severidadMin) return false;
        if (q) {
          const hay = [e.titulo, e.descripcion, e.zona, e.municipio, e.estado]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.severidad - a.severidad || b.created_at.localeCompare(a.created_at));
  }, [estructuras, categoria, severidadMin, busqueda]);

  // Al seleccionar (clic en marker o tarjeta), llevar la tarjeta a la vista.
  useEffect(() => {
    if (!seleccion || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-estructura-id="${seleccion}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [seleccion]);

  const hayFiltros = Boolean(categoria || severidadMin || busqueda.trim());
  function limpiar() {
    setCategoria("");
    setSeveridadMin(0);
    setBusqueda("");
  }

  const filtros = (
    <div className="space-y-3.5 border-b border-slate-200 p-3">
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          <IconSearch size={18} />
        </span>
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar título, sector o estado…"
          aria-label="Buscar reportes"
          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 min-h-11 focus:border-brand-500"
        />
      </div>

      {/* Tipo — chips que se acomodan en varias líneas, sin scroll */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Tipo
          </span>
          {hayFiltros && (
            <button
              type="button"
              onClick={limpiar}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
            >
              <IconX size={13} />
              Limpiar filtros
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoría">
          <button
            type="button"
            onClick={() => setCategoria("")}
            aria-pressed={categoria === ""}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium transition active:scale-95 ${
              categoria === ""
                ? "bg-slate-800 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Todas
            <span className="tabular-nums opacity-70">{estructuras.length}</span>
          </button>
          {CATEGORIA_ESTRUCTURA.map((c) => {
            const Icon = CATEGORY_ICON[c.value] ?? IconAlert;
            const n = conteoCategoria[c.value] ?? 0;
            const activo = categoria === c.value;
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategoria(activo ? "" : c.value)}
                aria-pressed={activo}
                disabled={n === 0 && !activo}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium transition active:scale-95 disabled:cursor-default disabled:opacity-40 ${
                  activo
                    ? "bg-slate-800 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={15} />
                {c.label}
                <span className="tabular-nums opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Gravedad — segmentado a todo el ancho, sin scroll */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Gravedad
        </span>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Filtrar por gravedad">
          {SEVERIDADES.map((s) => {
            const activo = severidadMin === s.value;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => setSeveridadMin(s.value)}
                aria-pressed={activo}
                className={`min-h-9 cursor-pointer rounded-lg border text-sm font-medium transition active:scale-95 ${
                  activo
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const lista = (
    <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain">
      {estado === "cargando" && (
        <div className="divide-y divide-slate-100">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      )}

      {estado === "error" && (
        <div className="m-4 rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
          <p className="text-sm font-medium text-amber-800">No se pudieron cargar los reportes.</p>
          <button
            type="button"
            onClick={cargar}
            className="mt-3 cursor-pointer rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
          >
            Reintentar
          </button>
        </div>
      )}

      {estado === "listo" && visibles.length === 0 && (
        <div className="m-4 rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <p className="text-slate-600">
            {hayFiltros ? "Ningún reporte coincide con los filtros." : "Aún no hay reportes."}
          </p>
          {hayFiltros ? (
            <button
              type="button"
              onClick={limpiar}
              className="mt-3 inline-block cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Limpiar filtros
            </button>
          ) : (
            <Link
              href="/estructuras/reportar"
              className="mt-3 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Reportar el primero
            </Link>
          )}
        </div>
      )}

      {estado === "listo" && visibles.length > 0 && (
        <div className="divide-y divide-slate-100">
          {visibles.map((e, i) => (
            <EstructuraCard
              key={e.id}
              estructura={e}
              selected={e.id === seleccion}
              onSelect={setSeleccion}
              index={i}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-[100dvh] flex-col">
      <header className="z-30 flex-none border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-bold text-brand-800">
            <IconArrowLeft size={18} className="text-slate-400" />
            Ayuda Terremoto Venezuela
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/"
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 sm:inline-flex"
            >
              Inicio
            </Link>
            <Link
              href="/registro"
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 sm:inline-flex"
            >
              Reportar víctima
            </Link>
            <Link
              href="/estructuras/reportar"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 hover:shadow-md active:scale-95"
            >
              <IconPin size={16} />
              <span className="hidden sm:inline">Reportar daño</span>
              <span className="sm:hidden">Reportar</span>
            </Link>
          </nav>
        </div>

        {/* toggle Lista / Mapa — solo móvil */}
        <div className="flex border-t border-slate-200 lg:hidden" role="tablist" aria-label="Vista">
          {(["lista", "mapa"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={vista === v}
              onClick={() => setVista(v)}
              className={`flex-1 cursor-pointer py-2.5 text-sm font-semibold transition-colors ${
                vista === v
                  ? "border-b-2 border-brand-600 text-brand-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {v === "lista" ? `Lista${estado === "listo" ? ` (${visibles.length})` : ""}` : "Mapa"}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 lg:flex-row">
        {/* sidebar (desktop) / pane Lista (móvil) */}
        <aside
          className={`w-full min-h-0 flex-col border-slate-200 lg:flex lg:w-[400px] lg:flex-none lg:border-r xl:w-[440px] ${
            vista === "lista" ? "flex" : "hidden lg:flex"
          }`}
        >
          {filtros}
          {estado === "listo" && (
            <div className="flex-none border-b border-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {visibles.length} {visibles.length === 1 ? "reporte" : "reportes"}
            </div>
          )}
          {lista}
        </aside>

        {/* mapa full-screen */}
        <div
          className={`relative min-h-0 flex-1 lg:block ${vista === "mapa" ? "block" : "hidden lg:block"}`}
        >
          <MapaEstructurasLazy
            estructuras={visibles}
            selectedId={seleccion}
            onSelect={setSeleccion}
            active={vista === "mapa"}
          />
        </div>
      </div>
    </div>
  );
}
