"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import MapaEstructurasLazy from "@/components/estructuras/MapaEstructurasLazy";
import { EstructuraCard } from "@/components/estructuras/EstructuraCard";
import { CATEGORIA_ESTRUCTURA } from "@/lib/constants";
import { listarEstructuras, type Estructura } from "@/lib/estructuras";
import {
  CATEGORY_ICON,
  IconAlert,
  IconPin,
  IconSearch,
  IconX,
} from "@/components/estructuras/icons";

const SEVERIDADES = [
  { value: 0, label: "Toda gravedad" },
  { value: 3, label: "Grave" },
  { value: 2, label: "Moderado+" },
  { value: 1, label: "Leve+" },
];

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex">
        <span className="w-1.5 flex-none bg-slate-200" />
        <div className="flex-1 animate-pulse space-y-3 p-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
            </div>
          </div>
          <div className="h-3 w-full rounded bg-slate-100" />
          <div className="flex gap-2">
            <div className="h-9 w-16 rounded-lg bg-slate-100" />
            <div className="h-9 w-16 rounded-lg bg-slate-100" />
          </div>
        </div>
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

  // Conteo por categoría (universo completo) para los chips.
  const conteoCategoria = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of estructuras) m[e.categoria] = (m[e.categoria] ?? 0) + 1;
    return m;
  }, [estructuras]);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return estructuras.filter((e) => {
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
    });
  }, [estructuras, categoria, severidadMin, busqueda]);

  const ordenadas = useMemo(() => {
    if (!seleccion) return visibles;
    return [...visibles].sort((a, b) => (a.id === seleccion ? -1 : b.id === seleccion ? 1 : 0));
  }, [visibles, seleccion]);

  const hayFiltros = Boolean(categoria || severidadMin || busqueda.trim());
  function limpiar() {
    setCategoria("");
    setSeveridadMin(0);
    setBusqueda("");
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="font-bold text-brand-800">
            Ayuda Terremoto Venezuela
          </Link>
          <Link
            href="/estructuras/reportar"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <IconPin size={16} />
            Reportar daño
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="text-2xl font-bold text-slate-900">Mapa de daños y estructuras</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Edificios dañados, vías bloqueadas y fallas de servicios reportados por la comunidad.
          La información la mantiene viva la gente: confirma lo que sigue vigente y marca lo que
          ya no. Así se ordena sola, sin que nadie tenga que aprobarla.
        </p>

        {/* ------------------------------ filtros ------------------------------ */}
        <div className="mt-5 space-y-3">
          <div className="relative max-w-md">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <IconSearch size={18} />
            </span>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por título, sector o estado…"
              aria-label="Buscar reportes"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 min-h-11 focus:border-brand-500"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
            <button
              type="button"
              onClick={() => setCategoria("")}
              aria-pressed={categoria === ""}
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors ${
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
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-40 ${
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

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex overflow-hidden rounded-lg border border-slate-200"
              role="group"
              aria-label="Filtrar por gravedad"
            >
              {SEVERIDADES.map((s) => {
                const activo = severidadMin === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setSeveridadMin(s.value)}
                    aria-pressed={activo}
                    className={`min-h-9 cursor-pointer px-3 text-sm font-medium transition-colors ${
                      activo ? "bg-brand-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
            {hayFiltros && (
              <button
                type="button"
                onClick={limpiar}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-slate-500 hover:text-slate-800"
              >
                <IconX size={15} />
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* ------------------------------- mapa -------------------------------- */}
        <div className="mt-4">
          <MapaEstructurasLazy estructuras={visibles} selectedId={seleccion} onSelect={setSeleccion} />
        </div>

        {/* ------------------------------ listado ------------------------------ */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">
              {estado === "listo"
                ? `${ordenadas.length} ${ordenadas.length === 1 ? "reporte" : "reportes"}`
                : "Reportes"}
            </h2>
          </div>

          {estado === "cargando" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          )}

          {estado === "error" && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
              <p className="text-sm font-medium text-amber-800">
                No se pudieron cargar los reportes.
              </p>
              <button
                type="button"
                onClick={cargar}
                className="mt-3 cursor-pointer rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
              >
                Reintentar
              </button>
            </div>
          )}

          {estado === "listo" && ordenadas.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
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

          {estado === "listo" && ordenadas.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {ordenadas.map((e) => (
                <EstructuraCard
                  key={e.id}
                  estructura={e}
                  selected={e.id === seleccion}
                  onFocus={setSeleccion}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
