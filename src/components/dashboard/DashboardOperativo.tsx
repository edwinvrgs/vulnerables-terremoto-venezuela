"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { CasoDashboard, CasoDetail } from "@/lib/dashboard";
import {
  casoTieneAlertaGps,
  nombreCaso,
  type DashboardPayload,
} from "@/lib/dashboard";
import {
  filtrarCasosDashboard,
  ordenarCasosDashboard,
  prioridadVisual,
  type EstadoCaso,
  type FiltrosDashboard,
} from "@/lib/dashboard-logic";
import {
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  DONDE_ESTA,
  ESTADO_CASO,
  NECESIDADES,
  SEVERIDAD_LESION,
  labelFor,
} from "@/lib/constants";
import MapaDashboardLazy from "./MapaDashboardLazy";

type Tab = "triage" | "mapa";

const badgeClass = {
  critica: "border-red-200 bg-red-50 text-red-700",
  urgente: "border-orange-200 bg-orange-50 text-orange-700",
  media: "border-yellow-200 bg-yellow-50 text-yellow-800",
  atendida: "border-green-200 bg-green-50 text-green-700",
  cerrada: "border-slate-200 bg-slate-100 text-slate-600",
};

export function DashboardOperativo() {
  const [casos, setCasos] = useState<CasoDashboard[]>([]);
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("triage");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filtros, setFiltros] = useState<FiltrosDashboard>({});

  async function fetchCasos() {
    const resp = await fetch("/api/dashboard/cases", { cache: "no-store" });
    const data = (await resp.json()) as DashboardPayload & { error?: string };
    if (!resp.ok) {
      throw new Error(data.error ?? "No se pudieron cargar los casos");
    }
    return data.casos;
  }

  async function cargarCasos() {
    setLoading(true);
    setError("");
    try {
      const nextCasos = await fetchCasos();
      setCasos(nextCasos);
      setSeleccionadoId((prev) => prev ?? nextCasos[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar los casos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function cargarInicial() {
      try {
        const nextCasos = await fetchCasos();
        if (!active) return;
        setCasos(nextCasos);
        setSeleccionadoId((prev) => prev ?? nextCasos[0]?.id ?? null);
      } catch (e) {
        if (!active) return;
        setError(e instanceof Error ? e.message : "No se pudieron cargar los casos");
      } finally {
        if (active) setLoading(false);
      }
    }
    void cargarInicial();
    return () => {
      active = false;
    };
  }, []);

  const visibles = useMemo(
    () => ordenarCasosDashboard(filtrarCasosDashboard(casos, filtros)),
    [casos, filtros],
  );
  const seleccionado = visibles.find((c) => c.id === seleccionadoId) ?? visibles[0] ?? null;
  const sinGps = casos.filter((c) => c.lat == null || c.lng == null).length;

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-4">
        <Resumen label="Total" value={casos.length} />
        <Resumen label="Atrapados" value={casos.filter((c) => c.atrapado_escombros).length} danger />
        <Resumen label="Críticos" value={casos.filter((c) => c.prioridad >= 50).length} />
        <Resumen label="Sin GPS" value={sinGps} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
          <input
            value={filtros.busqueda ?? ""}
            onChange={(e) => setFiltros((f) => ({ ...f, busqueda: e.target.value }))}
            placeholder="Buscar por cédula, nombre o número de caso"
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <div className="flex flex-wrap gap-2">
            <FiltroRapido label="Atrapados" active={!!filtros.atrapados} onClick={() => toggle("atrapados")} />
            <FiltroRapido label="Críticos" active={!!filtros.criticos} onClick={() => toggle("criticos")} />
            <FiltroRapido label="Sin asignar" active={!!filtros.sinAsignar} onClick={() => toggle("sinAsignar")} />
            <FiltroRapido label="Sin GPS" active={!!filtros.sinGps} onClick={() => toggle("sinGps")} />
          </div>
        </div>

        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Filtros avanzados
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <select
              value={filtros.estadoCaso ?? ""}
              onChange={(e) => setFiltros((f) => ({ ...f, estadoCaso: e.target.value as EstadoCaso | "" }))}
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            >
              <option value="">Todos los estados</option>
              {ESTADO_CASO.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>
            <input
              value={filtros.municipio ?? ""}
              onChange={(e) => setFiltros((f) => ({ ...f, municipio: e.target.value }))}
              placeholder="Municipio"
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            />
            <select
              value={filtros.necesidad ?? ""}
              onChange={(e) => setFiltros((f) => ({ ...f, necesidad: e.target.value }))}
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            >
              <option value="">Todas las necesidades</option>
              {NECESIDADES.map((n) => (
                <option key={n.value} value={n.value}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        </details>
      </section>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("triage")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === "triage" ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          Triage
        </button>
        <button
          type="button"
          onClick={() => setTab("mapa")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === "mapa" ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          Mapa
        </button>
      </div>

      {loading && <p className="rounded-lg bg-white p-4 text-sm text-slate-600">Cargando casos...</p>}
      {error && <p className="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700">{error}</p>}

      {!loading && !error && tab === "triage" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <section className="space-y-3">
            {visibles.length === 0 ? (
              <p className="rounded-lg bg-white p-4 text-sm text-slate-600">
                No hay casos que coincidan con los filtros.
              </p>
            ) : (
              visibles.map((caso) => (
                <CasoCard
                  key={caso.id}
                  caso={caso}
                  selected={seleccionado?.id === caso.id}
                  onSelect={() => setSeleccionadoId(caso.id)}
                  onUpdated={cargarCasos}
                />
              ))
            )}
          </section>
          <aside className="hidden xl:block">
            {seleccionado && <DetalleCaso caso={seleccionado} onUpdated={cargarCasos} />}
          </aside>
        </div>
      )}

      {!loading && !error && tab === "mapa" && (
        <MapaDashboardLazy casos={visibles as unknown as CasoDetail[]} seleccionadoId={seleccionado?.id ?? null} onSelect={setSeleccionadoId} />
      )}

      {seleccionado && tab === "triage" && (
        <div className="xl:hidden">
          <DetalleCaso caso={seleccionado} onUpdated={cargarCasos} />
        </div>
      )}
    </div>
  );

  function toggle(key: "atrapados" | "criticos" | "sinAsignar" | "sinGps") {
    setFiltros((f) => ({ ...f, [key]: !f[key] }));
  }
}

function Resumen({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${danger ? "text-red-600" : "text-slate-900"}`}>{value}</p>
    </div>
  );
}

function FiltroRapido({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${
        active ? "bg-brand-600 text-white" : "border border-slate-200 bg-white text-slate-700"
      }`}
    >
      {label}
    </button>
  );
}

function CasoCard({
  caso,
  selected,
  onSelect,
  onUpdated,
}: {
  caso: CasoDashboard;
  selected: boolean;
  onSelect: () => void;
  onUpdated: () => void;
}) {
  const visual = prioridadVisual(caso);
  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-sm ${
        selected ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"
      }`}
    >
      <button type="button" onClick={onSelect} className="block w-full text-left">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-slate-500">{caso.numero_caso}</p>
            <h3 className="text-lg font-bold text-slate-900">{nombreCaso(caso)}</h3>
          </div>
          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${badgeClass[visual]}`}>
            Prioridad {caso.prioridad}
          </span>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {[caso.sector, caso.parroquia, caso.municipio, caso.estado].filter(Boolean).join(", ") ||
            "Ubicación sin detalle"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {caso.atrapado_escombros && <Chip danger>Atrapado bajo escombros</Chip>}
          {caso.severidad_lesion === "grave" && <Chip danger>Herido grave</Chip>}
          {casoTieneAlertaGps(caso) && <Chip danger>Sin GPS</Chip>}
          <Chip>{labelFor(ESTADO_CASO, caso.estado_caso)}</Chip>
        </div>
      </button>
      <AccionesCaso caso={caso} onUpdated={onUpdated} compact />
    </article>
  );
}

function DetalleCaso({ caso, onUpdated }: { caso: CasoDashboard; onUpdated: () => void }) {
  return (
    <section className="sticky top-20 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">{caso.numero_caso}</p>
          <h2 className="text-xl font-bold text-slate-900">{nombreCaso(caso)}</h2>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${badgeClass[prioridadVisual(caso)]}`}>
          {labelFor(ESTADO_CASO, caso.estado_caso)}
        </span>
      </div>

      <div className="mt-4 grid gap-4 text-sm">
        <Bloque titulo="Contacto">
          <Dato label="Cédula" value={caso.cedula} />
          <Dato label="Teléfono" value={caso.telefono} />
          <Dato label="Contacto secundario" value={caso.telefono2} />
        </Bloque>
        <Bloque titulo="Ubicación">
          <Dato label="Estado / municipio" value={[caso.estado, caso.municipio].filter(Boolean).join(" / ")} />
          <Dato label="Sector" value={caso.sector} />
          <Dato label="Dirección" value={caso.direccion} />
          <Dato
            label="GPS"
            value={
              typeof caso.lat === "number" && typeof caso.lng === "number"
                ? `${caso.lat}, ${caso.lng}`
                : "Sin coordenadas"
            }
          />
        </Bloque>
        <Bloque titulo="Situación">
          <Dato label="Dónde está" value={labelFor(DONDE_ESTA, caso.donde_esta)} />
          <Dato label="Vivienda" value={labelFor(CONDICION_VIVIENDA, caso.condicion_vivienda)} />
          <Dato label="Comida" value={labelFor(DIAS_RESTANTES, caso.dias_comida)} />
          <Dato label="Agua potable" value={caso.tiene_agua ? "Sí" : "No"} />
          <Dato label="Necesidades" value={(caso.necesidades ?? []).map((n) => labelFor(NECESIDADES, n)).join(", ")} />
        </Bloque>
        <Bloque titulo="Salud y grupo">
          <Dato label="Lesión" value={labelFor(SEVERIDAD_LESION, caso.severidad_lesion)} />
          <Dato label="Grupo" value={`${caso.num_ninos ?? 0} niños · ${caso.num_adultos ?? 0} adultos · ${caso.num_ancianos ?? 0} mayores`} />
          <Dato label="Personas adicionales" value={String(caso.personas.length)} />
        </Bloque>
        <Bloque titulo="Notas internas">
          <p className="whitespace-pre-wrap text-slate-700">{caso.notas_internas || "Sin notas internas."}</p>
        </Bloque>
      </div>

      <AccionesCaso caso={caso} onUpdated={onUpdated} />
    </section>
  );
}

function AccionesCaso({ caso, onUpdated, compact }: { caso: CasoDashboard; onUpdated: () => void; compact?: boolean }) {
  const [nota, setNota] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function actualizar(payload: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const resp = await fetch(`/api/dashboard/cases/${caso.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) {
        setError(data.error ?? "No se pudo actualizar el caso");
        return;
      }
      setNota("");
      await onUpdated();
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`mt-4 ${compact ? "space-y-2" : "space-y-3"}`}>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => actualizar({ asignarme: true, estado_caso: "asignado" })} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
          Asignarme
        </button>
        <button type="button" disabled={busy} onClick={() => actualizar({ estado_caso: "en_camino" })} className="rounded-lg border border-orange-200 px-3 py-2 text-sm font-semibold text-orange-700 disabled:opacity-60">
          En camino
        </button>
        <button type="button" disabled={busy} onClick={() => actualizar({ estado_caso: "atendido" })} className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-700 disabled:opacity-60">
          Atendido
        </button>
      </div>
      {!compact && (
        <div className="grid gap-2">
          <textarea
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            rows={3}
            placeholder="Agregar nota interna"
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <button
            type="button"
            disabled={busy || !nota.trim()}
            onClick={() => actualizar({ nota })}
            className="rounded-lg border border-brand-300 px-3 py-2 text-sm font-semibold text-brand-700 disabled:opacity-60"
          >
            Guardar nota
          </button>
        </div>
      )}
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="font-bold text-slate-900">{titulo}</h3>
      <div className="mt-2 grid gap-1">{children}</div>
    </section>
  );
}

function Dato({ label, value }: { label: string; value?: string | null }) {
  return (
    <p className="text-slate-600">
      <span className="font-semibold text-slate-800">{label}:</span> {value || "No registrado"}
    </p>
  );
}

function Chip({ children, danger }: { children: ReactNode; danger?: boolean }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${danger ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"}`}>
      {children}
    </span>
  );
}
