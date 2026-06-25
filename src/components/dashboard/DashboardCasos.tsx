"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { CasoDetail } from "@/lib/dashboard";
import { casoTieneAlertaGps, nombreCaso } from "@/lib/dashboard";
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
  RELACION,
  SEVERIDAD_LESION,
  labelFor,
} from "@/lib/constants";
import MapaDashboardLazy from "./MapaDashboardLazy";

const badgeClass = {
  critica: "border-red-200 bg-red-50 text-red-700",
  urgente: "border-orange-200 bg-orange-50 text-orange-700",
  media: "border-yellow-200 bg-yellow-50 text-yellow-800",
  atendida: "border-green-200 bg-green-50 text-green-700",
  cerrada: "border-slate-200 bg-slate-100 text-slate-600",
};

type Vista = "lista" | "mapa";

export function DashboardCasos() {
  const [casos, setCasos] = useState<CasoDetail[]>([]);
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filtros, setFiltros] = useState<FiltrosDashboard>({});
  const [vista, setVista] = useState<Vista>("lista");

  async function fetchCasos() {
    const resp = await fetch("/api/dashboard/public-cases", { cache: "no-store" });
    const data = await resp.json() as { casos: Record<string, unknown>[]; error?: string };
    if (!resp.ok) throw new Error(data.error ?? "No se pudieron cargar los casos");
    return data.casos.map((c) => {
      for (const key of ["cedula","telefono","direccion","coordinador_id","notas_internas","telefono2","precision_gps","origen_ubicacion","nombre_refugio","es_voluntario","nombre_voluntario","telefono_voluntario","org_voluntario","updated_at"] as const) {
        if (!(key in c)) c[key] = null;
      }
      return c as unknown as CasoDetail;
    });
  }

  useEffect(() => {
    let active = true;
    async function cargar() {
      try {
        const next = await fetchCasos();
        if (!active) return;
        setCasos(next);
      } catch (e) {
        if (!active) return;
        setError(e instanceof Error ? e.message : "No se pudieron cargar los casos");
      } finally {
        if (active) setLoading(false);
      }
    }
    void cargar();
    return () => { active = false; };
  }, []);

  async function recargarCaso() {
    try {
      const next = await fetchCasos();
      setCasos(next);
    } catch { /* keep current */ }
  }

  const visibles = useMemo(
    () => ordenarCasosDashboard(filtrarCasosDashboard(casos, filtros)),
    [casos, filtros],
  );
  const seleccionado = visibles.find((c) => c.id === seleccionadoId) ?? null;

  function downloadBlob(content: string, filename: string, mimeType: string) {
    const blob = new Blob([`\ufeff${content}`], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportarCSV() {
    const headers = [
      "Número de caso", "Nombre", "Apellido", "Estado", "Municipio", "Parroquia",
      "Sector", "Prioridad", "Estado del caso", "Atrapado", "Lesión",
      "Necesidades", "Días de comida", "Tiene agua", "Dónde está",
      "Niños", "Adultos", "Adultos mayores", "Con discapacidad", "Fecha de reporte",
    ];

    const rows = visibles.map((c) => [
      c.numero_caso, c.primer_nombre, c.primer_apellido,
      c.estado ?? "", c.municipio ?? "", c.parroquia ?? "", c.sector ?? "",
      String(c.prioridad), labelFor(ESTADO_CASO, c.estado_caso),
      c.atrapado_escombros ? "Sí" : "No",
      labelFor(SEVERIDAD_LESION, c.severidad_lesion) || "",
      (c.necesidades ?? []).map((n) => labelFor(NECESIDADES, n)).join("; "),
      labelFor(DIAS_RESTANTES, c.dias_comida) || "",
      c.tiene_agua ? "Sí" : "No", labelFor(DONDE_ESTA, c.donde_esta) || "",
      String(c.num_ninos ?? ""), String(c.num_adultos ?? ""),
      String(c.num_ancianos ?? ""), String(c.num_discapacidad ?? ""),
      new Date(c.created_at).toLocaleDateString("es-VE"),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));

    downloadBlob([headers.join(","), ...rows].join("\n"), "casos.csv", "text/csv");
  }

  function exportarGeoJSON() {
    const features = visibles
      .filter((c) => c.lat != null && c.lng != null)
      .map((c) => ({
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [c.lng, c.lat] },
        properties: {
          id: c.numero_caso, nombre: nombreCaso(c),
          estado: c.estado, municipio: c.municipio, parroquia: c.parroquia, sector: c.sector,
          prioridad: c.prioridad, estado_caso: c.estado_caso,
          atrapado: c.atrapado_escombros, lesion: c.severidad_lesion,
          necesidades: (c.necesidades ?? []).join("; "),
          fecha: c.created_at,
        },
      }));

    if (features.length === 0) {
      alert("No hay casos con coordenadas para exportar.");
      return;
    }
    downloadBlob(JSON.stringify({ type: "FeatureCollection", features }, null, 2), "casos.geojson", "application/geo+json");
  }

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Resumen label="Total" value={casos.length} />
        <Resumen label="Atrapados" value={casos.filter((c) => c.atrapado_escombros).length} danger />
        <Resumen label="Críticos" value={casos.filter((c) => c.prioridad >= 50).length} />
        <Resumen label="Hoy" value={casos.filter((c) => { const d = new Date(c.created_at); const hoy = new Date(); return d.toDateString() === hoy.toDateString(); }).length} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <input
          value={filtros.busqueda ?? ""}
          onChange={(e) => setFiltros((f) => ({ ...f, busqueda: e.target.value }))}
          placeholder="Buscar por nombre o número de caso"
          className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
        />
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">Filtros avanzados</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <select value={filtros.estadoCaso ?? ""} onChange={(e) => setFiltros((f) => ({ ...f, estadoCaso: e.target.value as EstadoCaso | "" }))} className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base">
              <option value="">Todos los estados</option>
              {ESTADO_CASO.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
            </select>
            <input value={filtros.municipio ?? ""} onChange={(e) => setFiltros((f) => ({ ...f, municipio: e.target.value }))} placeholder="Municipio" className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
            <select value={filtros.necesidad ?? ""} onChange={(e) => setFiltros((f) => ({ ...f, necesidad: e.target.value }))} className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base">
              <option value="">Todas las necesidades</option>
              {NECESIDADES.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
            </select>
          </div>
        </details>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {(["lista", "mapa"] as Vista[]).map((v) => (
            <button key={v} type="button" onClick={() => { setVista(v); setSeleccionadoId(null); }} className={`rounded-lg px-4 py-2 text-sm font-semibold ${vista === v ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
              {v === "lista" ? "Lista" : "Mapa"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={exportarCSV} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">CSV</button>
          <button type="button" onClick={exportarGeoJSON} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">GeoJSON</button>
        </div>
      </div>

      {loading && <p className="rounded-lg bg-white p-4 text-sm text-slate-600">Cargando casos...</p>}
      {error && <p className="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700">{error}</p>}

      {!loading && !error && vista === "mapa" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-4">
            <MapaDashboardLazy casos={visibles} seleccionadoId={seleccionadoId} onSelect={setSeleccionadoId} />
            <CasosSinGPS casos={visibles} onSelect={setSeleccionadoId} />
          </div>
          <aside className="hidden xl:block">
            {seleccionado && <DetalleCasoPublico caso={seleccionado} onRecargar={recargarCaso} />}
          </aside>
        </div>
      )}

      {!loading && !error && vista === "lista" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <section className="space-y-3">
            {visibles.length === 0 ? (
              <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No hay casos que coincidan con los filtros.</p>
            ) : visibles.map((caso) => (
              <CasoCard
                key={caso.id}
                caso={caso}
                selected={seleccionado?.id === caso.id}
                onSelect={() => setSeleccionadoId((prev) => (prev === caso.id ? null : caso.id))}
                onRecargar={recargarCaso}
              />
            ))}
          </section>
          <aside className="hidden xl:block">
            {seleccionado && <DetalleCasoPublico caso={seleccionado} onRecargar={recargarCaso} />}
          </aside>
        </div>
      )}

      {seleccionado && vista === "mapa" && (
        <div className="xl:hidden">
          <DetalleCasoPublico caso={seleccionado} onClose={() => setSeleccionadoId(null)} onRecargar={recargarCaso} />
        </div>
      )}
    </div>
  );
}

function CasosSinGPS({ casos, onSelect }: { casos: CasoDetail[]; onSelect: (id: string) => void }) {
  const sinGps = casos.filter((c) => c.lat == null || c.lng == null);
  if (sinGps.length === 0) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-slate-900">
        {sinGps.length} caso{sinGps.length === 1 ? "" : "s"} sin coordenadas
      </h2>
      <p className="mt-0.5 text-xs text-slate-500">No aparecen como pin en el mapa.</p>
      <div className="mt-3 space-y-2">
        {sinGps.map((caso) => (
          <button
            key={caso.id}
            type="button"
            onClick={() => onSelect(caso.id)}
            className="block w-full rounded-lg border border-slate-100 p-2.5 text-left hover:bg-slate-50"
          >
            <span className="text-sm font-semibold text-slate-900">{nombreCaso(caso)}</span>
            <span className="ml-2 text-xs text-slate-500">{caso.numero_caso}</span>
            {casoTieneAlertaGps(caso) && (
              <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                Atrapado sin GPS
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

function Resumen({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold sm:text-3xl ${danger ? "text-red-600" : "text-slate-900"}`}>{value}</p>
    </div>
  );
}

function CasoCard({
  caso, selected, onSelect, onRecargar,
}: {
  caso: CasoDetail;
  selected: boolean;
  onSelect: () => void;
  onRecargar?: () => Promise<void>;
}) {
  const visual = prioridadVisual(caso);
  return (
    <article className={`rounded-xl border bg-white shadow-sm ${selected ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"}`}>
      <button type="button" onClick={onSelect} className="block w-full p-4 text-left">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-slate-500">{caso.numero_caso}</p>
            <h3 className="text-lg font-bold text-slate-900">{nombreCaso(caso)}</h3>
          </div>
          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${badgeClass[visual]}`}>Prioridad {caso.prioridad}</span>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {[caso.sector, caso.parroquia, caso.municipio, caso.estado].filter(Boolean).join(", ") || "Ubicación sin detalle"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {caso.atrapado_escombros && <Chip danger>Atrapado bajo escombros</Chip>}
          {caso.severidad_lesion === "grave" && <Chip danger>Herido grave</Chip>}
          <Chip>{labelFor(ESTADO_CASO, caso.estado_caso)}</Chip>
        </div>
      </button>
      {selected && (
        <div className="border-t border-slate-100 xl:hidden">
          <DetalleCasoPublico caso={caso} compact onClose={onSelect} onRecargar={onRecargar} />
        </div>
      )}
    </article>
  );
}

function DetalleCasoPublico({
  caso, compact, onClose, onRecargar,
}: {
  caso: CasoDetail;
  compact?: boolean;
  onClose?: () => void;
  onRecargar?: () => Promise<void>;
}) {
  const visual = prioridadVisual(caso);
  const hace = diasDesde(caso.created_at);

  return (
    <section className={`${compact ? "" : "sticky top-20 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"}`}>
      {!compact && (
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-500">{caso.numero_caso}</p>
            <h2 className="text-xl font-bold text-slate-900">{nombreCaso(caso)}</h2>
            <p className="mt-1 text-sm text-slate-500">Reportado {hace}</p>
          </div>
          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${badgeClass[visual]}`}>{labelFor(ESTADO_CASO, caso.estado_caso)}</span>
        </div>
      )}

      <div className={`grid gap-4 text-sm ${compact ? "p-4" : "mt-4"}`}>
        <Bloque titulo="Ubicación">
          <Dato label="Estado" value={caso.estado} />
          <Dato label="Municipio" value={caso.municipio} />
          <Dato label="Parroquia" value={caso.parroquia} />
          <Dato label="Sector" value={caso.sector} />
        </Bloque>

        <Bloque titulo="Situación">
          <Dato label="Dónde está" value={labelFor(DONDE_ESTA, caso.donde_esta)} />
          <Dato label="Vivienda" value={labelFor(CONDICION_VIVIENDA, caso.condicion_vivienda)} />
          {caso.pct_dano != null && <Dato label="Daño estimado" value={`${caso.pct_dano}%`} />}
          <Dato label="Comida" value={labelFor(DIAS_RESTANTES, caso.dias_comida)} />
          <Dato label="Agua potable" value={caso.tiene_agua ? "Sí" : "No"} />
          <Dato label="Ropa" value={caso.tiene_ropa == null ? undefined : caso.tiene_ropa ? "Sí" : "No"} />
          <Dato label="Electricidad" value={caso.tiene_electricidad == null ? undefined : caso.tiene_electricidad ? "Sí" : "No"} />
          <Dato label="Necesidades" value={(caso.necesidades ?? []).map((n) => labelFor(NECESIDADES, n)).join(", ")} />
          {caso.notas && <div className="mt-1"><p className="font-semibold text-slate-800">Notas</p><p className="mt-0.5 whitespace-pre-wrap text-slate-600">{caso.notas}</p></div>}
        </Bloque>

        <Bloque titulo="Salud">
          <Dato label="Lesión" value={labelFor(SEVERIDAD_LESION, caso.severidad_lesion)} />
          {caso.recibio_atencion != null && <Dato label="Recibió atención" value={caso.recibio_atencion ? "Sí" : "No"} />}
          {caso.condiciones.length > 0 && (
            <div className="mt-1">
              <p className="font-semibold text-slate-800">Condiciones médicas</p>
              {caso.condiciones.map((c) => (
                <p key={c.id} className="mt-0.5 text-slate-600">
                  {(c.condiciones ?? []).join(", ")}
                  {c.requiere_medicacion && c.dias_medicacion && <span className="block text-xs text-slate-500">Medicación: {labelFor(DIAS_RESTANTES, c.dias_medicacion)}</span>}
                </p>
              ))}
            </div>
          )}
        </Bloque>

        <Bloque titulo="Grupo familiar">
          <Dato label="Niños (0–17)" value={caso.num_ninos != null ? String(caso.num_ninos) : undefined} />
          <Dato label="Adultos (18–64)" value={caso.num_adultos != null ? String(caso.num_adultos) : undefined} />
          <Dato label="Adultos mayores (65+)" value={caso.num_ancianos != null ? String(caso.num_ancianos) : undefined} />
          <Dato label="Personas con discapacidad" value={caso.num_discapacidad != null ? String(caso.num_discapacidad) : undefined} />
          {caso.personas.length > 0 && (
            <div className="mt-2 space-y-2">
              <p className="font-semibold text-slate-800">Miembros del grupo</p>
              {caso.personas.map((p) => (
                <p key={p.id} className="text-sm text-slate-600">
                  {p.nombre}{p.relacion && <> · {labelFor(RELACION, p.relacion)}</>}{p.esta_herido && <span className="text-red-600"> · Herido</span>}{p.severidad_lesion === "grave" && <span className="font-semibold text-red-700"> (grave)</span>}
                </p>
              ))}
            </div>
          )}
        </Bloque>

        {caso.historial.length > 0 && (
          <Bloque titulo="Historial de estado">
            {caso.historial.map((h) => (
              <p key={h.id} className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{labelFor(ESTADO_CASO, h.estado)}</span>
                {" — "}
                {new Date(h.created_at).toLocaleString("es-VE", { dateStyle: "short", timeStyle: "short" })}
              </p>
            ))}
          </Bloque>
        )}

        <ComentariosSection caso={caso} onComentarioAgregado={() => { if (onRecargar) void onRecargar(); }} />
      </div>

      {compact && onClose && (
        <button type="button" onClick={onClose} className="w-full border-t border-slate-100 p-3 text-center text-sm font-semibold text-slate-500 hover:text-slate-700">Cerrar</button>
      )}
    </section>
  );
}

function ComentariosSection({ caso, onComentarioAgregado }: { caso: CasoDetail; onComentarioAgregado: () => void }) {
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || !comentario.trim()) return;
    setEnviando(true);
    setError("");
    setExito(false);
    try {
      const resp = await fetch(`/api/dashboard/cases/${caso.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: nombre.trim(), contacto: contacto.trim(), comentario: comentario.trim() }),
      });
      const data = await resp.json() as { error?: string };
      if (!resp.ok) throw new Error(data.error ?? "No se pudo enviar el comentario");
      setNombre("");
      setContacto("");
      setComentario("");
      setExito(true);
      onComentarioAgregado();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al enviar");
    } finally {
      setEnviando(false);
    }
  }

  const content = (
    <div className="space-y-4">
      {caso.comentarios.length > 0 && (
        <div className="space-y-3">
          {caso.comentarios.map((c) => (
            <div key={c.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-800">{c.nombre}</span>
                <span className="text-xs text-slate-400">{diasDesde(c.created_at)}</span>
              </div>
              {c.contacto && <p className="text-xs text-slate-500">{c.contacto}</p>}
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{c.comentario}</p>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre *" required className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
        <input value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="Teléfono o email (opcional)" className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
        <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Escribe un comentario... *" required rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
        {error && <p className="text-sm font-medium text-red-700">{error}</p>}
        {exito && <p className="text-sm font-medium text-green-700">Comentario publicado.</p>}
        <button type="submit" disabled={enviando || !nombre.trim() || !comentario.trim()} className="min-h-11 w-full rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-60">
          {enviando ? "Enviando..." : "Publicar comentario"}
        </button>
      </form>
    </div>
  );

  return (
    <section>
      <h3 className="font-bold text-slate-900">Comentarios ({caso.comentarios.length})</h3>
      <div className="mt-2">
        <div className="hidden xl:block">{content}</div>
        <details className="xl:hidden">
          <summary className="cursor-pointer text-sm font-semibold text-brand-700">
            {caso.comentarios.length > 0 ? "Ver comentarios o agregar uno" : "Agregar comentario"}
          </summary>
          <div className="mt-3">{content}</div>
        </details>
      </div>
    </section>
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
      <span className="font-semibold text-slate-800">{label}:</span> {value ?? "No registrado"}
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

function diasDesde(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const horas = Math.floor(diff / 3_600_000);
  if (horas < 1) return "hace menos de 1 hora";
  if (horas < 24) return `hace ${horas} hora${horas === 1 ? "" : "s"}`;
  const dias = Math.floor(horas / 24);
  if (dias === 1) return "ayer";
  return `hace ${dias} días`;
}
