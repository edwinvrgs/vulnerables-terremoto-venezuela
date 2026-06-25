"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import MapaEstructurasLazy from "@/components/estructuras/MapaEstructurasLazy";
import { EstructuraCard } from "@/components/estructuras/EstructuraCard";
import { CATEGORIA_ESTRUCTURA } from "@/lib/constants";
import { listarEstructuras, type Estructura } from "@/lib/estructuras";

export default function EstructurasPage() {
  const [estructuras, setEstructuras] = useState<Estructura[]>([]);
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">("cargando");
  const [categoria, setCategoria] = useState<string>("");
  const [seleccion, setSeleccion] = useState<string | null>(null);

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

  const visibles = useMemo(
    () => (categoria ? estructuras.filter((e) => e.categoria === categoria) : estructuras),
    [estructuras, categoria],
  );

  const ordenadas = useMemo(() => {
    if (!seleccion) return visibles;
    return [...visibles].sort((a, b) =>
      a.id === seleccion ? -1 : b.id === seleccion ? 1 : 0,
    );
  }, [visibles, seleccion]);

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="font-bold text-brand-800">
            Ayuda Terremoto Venezuela
          </Link>
          <Link
            href="/estructuras/reportar"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Reportar daño
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="text-2xl font-bold text-slate-900">Mapa de daños y estructuras</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Edificios dañados, vías bloqueadas y fallas de servicios reportados por la
          comunidad. La información la mantiene viva la gente: confirma con 👍 lo que
          sigue vigente y marca con 👎 lo que ya no. Así se ordena sola, sin que nadie
          tenga que aprobarla.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoria("")}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              categoria === ""
                ? "bg-slate-800 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Todas
          </button>
          {CATEGORIA_ESTRUCTURA.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategoria(c.value)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                categoria === c.value
                  ? "bg-slate-800 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <MapaEstructurasLazy estructuras={visibles} onSelect={setSeleccion} />
        </div>

        <div className="mt-6">
          {estado === "cargando" && (
            <p className="text-sm text-slate-500">Cargando reportes…</p>
          )}
          {estado === "error" && (
            <p className="text-sm font-medium text-urgente">
              No se pudieron cargar los reportes. Recarga la página.
            </p>
          )}
          {estado === "listo" && ordenadas.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
              <p className="text-slate-600">Aún no hay reportes en esta categoría.</p>
              <Link
                href="/estructuras/reportar"
                className="mt-3 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Reportar el primero
              </Link>
            </div>
          )}
          {estado === "listo" && ordenadas.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {ordenadas.map((e) => (
                <EstructuraCard key={e.id} estructura={e} />
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
