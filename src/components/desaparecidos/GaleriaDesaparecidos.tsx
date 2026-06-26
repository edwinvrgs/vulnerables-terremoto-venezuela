"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  listarDesaparecidos,
  marcarLocalizado,
  type PersonaDesaparecida,
} from "@/lib/desaparecidos";

/* -------------------------------------------------------------------------- */
/* Icons (inline SVG, no emoji — stroke 2, 24×24 viewBox)                    */
/* -------------------------------------------------------------------------- */

function IconPin(p: { size?: number; className?: string }) {
  return (
    <svg width={p.size ?? 14} height={p.size ?? 14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
function IconCalendar(p: { size?: number; className?: string }) {
  return (
    <svg width={p.size ?? 14} height={p.size ?? 14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function IconSearch(p: { size?: number; className?: string }) {
  return (
    <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
function IconUser(p: { size?: number; className?: string }) {
  return (
    <svg width={p.size ?? 28} height={p.size ?? 28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}
function IconPhone(p: { size?: number; className?: string }) {
  return (
    <svg width={p.size ?? 14} height={p.size ?? 14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
function IconCheck(p: { size?: number; className?: string }) {
  return (
    <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
function IconX(p: { size?: number; className?: string }) {
  return (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Status pill                                                                */
/* -------------------------------------------------------------------------- */

function EstadoPill({ estado }: { estado: PersonaDesaparecida["estado_busqueda"] }) {
  const localizado = estado === "localizado";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        localizado ? "bg-atendida/10 text-atendida" : "bg-critica/10 text-critica"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${localizado ? "bg-atendida" : "bg-critica"}`}
        aria-hidden="true"
      />
      {localizado ? "Localizado a salvo" : "Sin contacto"}
    </span>
  );
}

function fechaCorta(iso: string) {
  return new Date(iso).toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" });
}

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

function PersonaCard({ p, onSelect }: { p: PersonaDesaparecida; onSelect: () => void }) {
  const lugar = [p.direccion, p.municipio, p.estado].filter(Boolean).join(", ");
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-brand-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
    >
      <div className="relative aspect-[4/3] w-full bg-slate-100">
        {p.foto_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.foto_url} alt={`Foto de ${p.primer_nombre} ${p.primer_apellido}`} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300">
            <IconUser size={40} />
          </div>
        )}
        <div className="absolute left-2 top-2">
          <EstadoPill estado={p.estado_busqueda} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="font-bold text-slate-900">
          {p.primer_nombre} {p.primer_apellido}
        </p>
        {p.edad != null && <p className="text-sm text-slate-500">{p.edad} años</p>}
        {lugar && (
          <p className="flex items-center gap-1.5 text-sm text-slate-600">
            <IconPin className="shrink-0 text-slate-400" />
            <span className="truncate">{lugar}</span>
          </p>
        )}
        <p className="mt-auto flex items-center gap-1.5 pt-1 text-xs text-slate-400">
          <IconCalendar className="shrink-0" />
          {fechaCorta(p.created_at)}
        </p>
      </div>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail modal                                                               */
/* -------------------------------------------------------------------------- */

function DetalleModal({
  p,
  onClose,
  onLocalizado,
}: {
  p: PersonaDesaparecida;
  onClose: () => void;
  onLocalizado: (numeroCaso: string) => void;
}) {
  const [codigo, setCodigo] = useState("");
  const [estado, setEstado] = useState<"idle" | "enviando" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function confirmar() {
    if (!codigo.trim()) {
      setError("Ingresa el número de caso o el teléfono de quien reportó.");
      return;
    }
    setEstado("enviando");
    setError(null);
    try {
      const ok = await marcarLocalizado(p.numero_caso, codigo.trim());
      if (!ok) {
        setEstado("error");
        setError("No coincide con el número de caso ni el teléfono registrado.");
        return;
      }
      onLocalizado(p.numero_caso);
    } catch (e) {
      setEstado("error");
      setError(e instanceof Error ? e.message : "No se pudo actualizar. Intenta de nuevo.");
    }
  }

  const lugar = [p.direccion, p.municipio, p.estado].filter(Boolean).join(", ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de ${p.primer_nombre} ${p.primer_apellido}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <div className="aspect-[4/3] w-full bg-slate-100">
            {p.foto_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.foto_url} alt={`Foto de ${p.primer_nombre} ${p.primer_apellido}`} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-300">
                <IconUser size={56} />
              </div>
            )}
          </div>
          <div className="absolute left-3 top-3">
            <EstadoPill estado={p.estado_busqueda} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900/70 text-white hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <IconX />
          </button>
        </div>

        <div className="p-5">
          <h2 className="text-xl font-bold text-slate-900">
            {p.primer_nombre} {p.primer_apellido}
          </h2>
          {p.edad != null && <p className="text-sm text-slate-500">{p.edad} años</p>}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <IconPin /> Última ubicación
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">{lugar || "No indicada"}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <IconCalendar /> Sin contacto desde
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {p.sin_contacto_desde ? fechaCorta(p.sin_contacto_desde) : "Fecha no indicada"}
              </p>
            </div>
          </div>

          {(p.nombre_voluntario || p.telefono_voluntario) && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm">
              <IconPhone className="shrink-0 text-slate-500" />
              <span className="font-semibold uppercase tracking-wide text-slate-500">Reporta</span>
              <span className="font-medium text-slate-800">
                {[p.nombre_voluntario, p.telefono_voluntario].filter(Boolean).join(" · ")}
              </span>
            </div>
          )}

          {p.estado_busqueda === "localizado" ? (
            <div className="mt-5 rounded-xl border border-atendida/30 bg-atendida/10 p-4 text-sm font-medium text-atendida">
              <span className="inline-flex items-center gap-1.5">
                <IconCheck /> Esta persona ya fue marcada como localizada.
              </span>
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-atendida/30 bg-atendida/10 p-4">
              <p className="text-sm font-semibold text-atendida">¿Ya lograste comunicarte?</p>
              <p className="mt-1 text-sm text-slate-700">
                Márcala como localizada y su familia podrá respirar tranquila.
              </p>
              <label htmlFor="codigo-verificacion" className="mt-3 block text-xs font-medium text-slate-600">
                Número de caso o teléfono de quien reportó
              </label>
              <input
                id="codigo-verificacion"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="Ej. VEN-2026-A3F2B1C4"
                aria-invalid={!!error}
                aria-describedby={error ? "codigo-err" : undefined}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
              {error && (
                <p id="codigo-err" role="alert" className="mt-1.5 text-sm font-medium text-critica">
                  {error}
                </p>
              )}
              <button
                type="button"
                onClick={confirmar}
                disabled={estado === "enviando"}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-atendida px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-400 disabled:opacity-60 sm:w-auto"
              >
                <IconCheck /> {estado === "enviando" ? "Verificando…" : "Marcar como localizada"}
              </button>
            </div>
          )}

          <p className="mt-4 text-xs text-slate-400">
            Caso {p.numero_caso} · reportado el {fechaCorta(p.created_at)}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Gallery                                                                    */
/* -------------------------------------------------------------------------- */

type Filtro = "todos" | "sin_contacto" | "localizado";

export function GaleriaDesaparecidos() {
  const [personas, setPersonas] = useState<PersonaDesaparecida[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busqueda, setBusqueda] = useState("");
  const [seleccionada, setSeleccionada] = useState<PersonaDesaparecida | null>(null);

  useEffect(() => {
    listarDesaparecidos()
      .then(setPersonas)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar la lista."));
  }, []);

  const filtradas = useMemo(() => {
    if (!personas) return [];
    const q = busqueda.trim().toLowerCase();
    return personas.filter((p) => {
      if (filtro !== "todos" && p.estado_busqueda !== filtro) return false;
      if (!q) return true;
      const nombre = `${p.primer_nombre} ${p.primer_apellido}`.toLowerCase();
      const lugar = [p.direccion, p.municipio, p.estado].filter(Boolean).join(" ").toLowerCase();
      return nombre.includes(q) || lugar.includes(q);
    });
  }, [personas, filtro, busqueda]);

  function marcarComoLocalizadaEnLista(numeroCaso: string) {
    setPersonas((prev) =>
      prev?.map((p) => (p.numero_caso === numeroCaso ? { ...p, estado_busqueda: "localizado" } : p)) ?? prev,
    );
    setSeleccionada((prev) => (prev ? { ...prev, estado_busqueda: "localizado" } : prev));
  }

  const conteo = {
    sin_contacto: personas?.filter((p) => p.estado_busqueda === "sin_contacto").length ?? 0,
    localizado: personas?.filter((p) => p.estado_busqueda === "localizado").length ?? 0,
  };

  const tabs: { id: Filtro; label: string; dot?: string }[] = [
    { id: "todos", label: "Todos" },
    { id: "sin_contacto", label: `Sin contacto${personas ? ` (${conteo.sin_contacto})` : ""}`, dot: "bg-critica" },
    { id: "localizado", label: `Localizados${personas ? ` (${conteo.localizado})` : ""}`, dot: "bg-atendida" },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por estado">
          {tabs.map((t) => {
            const activo = filtro === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => setFiltro(t.id)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                  activo
                    ? "bg-brand-800 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {t.dot && <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} aria-hidden="true" />}
                {t.label}
              </button>
            );
          })}
        </div>

        <label className="relative block">
          <span className="sr-only">Buscar por nombre o lugar</span>
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o lugar…"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 sm:w-64"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 p-3 text-sm font-medium text-critica">
          {error}
        </p>
      )}

      {!personas && !error && (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      )}

      {personas && filtradas.length === 0 && (
        <p className="mt-10 text-center text-sm text-slate-500">
          No hay reportes que coincidan con la búsqueda.{" "}
          <Link href="/registro" className="font-medium text-brand-700 hover:underline">
            Reportar a una persona
          </Link>
        </p>
      )}

      {filtradas.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtradas.map((p) => (
            <PersonaCard key={p.numero_caso} p={p} onSelect={() => setSeleccionada(p)} />
          ))}
        </div>
      )}

      {seleccionada && (
        <DetalleModal
          p={seleccionada}
          onClose={() => setSeleccionada(null)}
          onLocalizado={marcarComoLocalizadaEnLista}
        />
      )}
    </div>
  );
}
