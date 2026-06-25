"use client";

import { useState } from "react";
import {
  CATEGORIA_ESTRUCTURA,
  ESTADO_ESTRUCTURA,
  NIVEL_CONFIANZA,
  labelFor,
} from "@/lib/constants";
import {
  getVotoLocal,
  reportarAbusoEstructura,
  setVotoLocal,
  severidadMeta,
  votarEstructura,
  type Estructura,
} from "@/lib/estructuras";

const CONFIANZA_STYLE: Record<string, string> = {
  confirmado: "bg-brand-50 text-brand-800 border-brand-200",
  reportado: "bg-amber-50 text-amber-800 border-amber-200",
  sin_verificar: "bg-slate-50 text-slate-600 border-slate-200",
};

export function EstructuraCard({ estructura }: { estructura: Estructura }) {
  const [up, setUp] = useState(estructura.up_votos);
  const [down, setDown] = useState(estructura.down_votos);
  const [confianza, setConfianza] = useState(estructura.nivel_confianza);
  const [miVoto, setMiVoto] = useState<1 | -1 | undefined>(() =>
    getVotoLocal(estructura.id),
  );
  const [votando, setVotando] = useState(false);

  const [mostrarReporte, setMostrarReporte] = useState(false);
  const [telefono, setTelefono] = useState("");
  const [motivo, setMotivo] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [reporteEstado, setReporteEstado] = useState<"idle" | "enviando" | "ok" | "error">("idle");
  const [reporteError, setReporteError] = useState<string | null>(null);

  const { color, label: sevLabel } = severidadMeta(estructura.severidad);
  const lugar = [estructura.zona, estructura.municipio, estructura.estado]
    .filter(Boolean)
    .join(", ");

  async function votar(valor: 1 | -1) {
    if (votando) return;
    setVotando(true);
    try {
      const r = await votarEstructura(estructura.id, valor);
      setUp(r.up_votos);
      setDown(r.down_votos);
      setConfianza(r.nivel_confianza);
      setMiVoto(valor);
      setVotoLocal(estructura.id, valor);
    } catch {
      /* el voto es best-effort; no rompemos la UI */
    } finally {
      setVotando(false);
    }
  }

  async function enviarReporte(e: React.FormEvent) {
    e.preventDefault();
    setReporteEstado("enviando");
    setReporteError(null);
    try {
      await reportarAbusoEstructura(estructura.id, { telefono, motivo, website });
      setReporteEstado("ok");
    } catch (err) {
      setReporteEstado("error");
      setReporteError(err instanceof Error ? err.message : "No se pudo reportar");
    }
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 flex-none rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            <h3 className="truncate font-semibold text-slate-900">{estructura.titulo}</h3>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {labelFor(CATEGORIA_ESTRUCTURA, estructura.categoria)}
            {" · "}
            {sevLabel}
            {estructura.estado_estructura
              ? ` · ${labelFor(ESTADO_ESTRUCTURA, estructura.estado_estructura)}`
              : ""}
          </p>
        </div>
        <span
          className={`flex-none rounded-full border px-2.5 py-1 text-xs font-medium ${
            CONFIANZA_STYLE[confianza] ?? CONFIANZA_STYLE.sin_verificar
          }`}
        >
          {NIVEL_CONFIANZA[confianza] ?? confianza}
        </span>
      </div>

      {estructura.descripcion && (
        <p className="mt-2 text-sm text-slate-700">{estructura.descripcion}</p>
      )}

      {(lugar || estructura.direccion) && (
        <p className="mt-2 text-xs text-slate-500">
          📍 {estructura.direccion ? `${estructura.direccion}` : ""}
          {estructura.direccion && lugar ? " — " : ""}
          {lugar}
          {estructura.ubicacion_aproximada ? " (aproximada)" : ""}
        </p>
      )}
      {estructura.fuente && (
        <p className="mt-1 text-xs text-slate-400">Fuente: {estructura.fuente}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => votar(1)}
          disabled={votando}
          aria-pressed={miVoto === 1}
          aria-label="Sigue vigente"
          title="Sigue vigente"
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium disabled:opacity-60 ${
            miVoto === 1
              ? "border-brand-600 bg-brand-50 text-brand-800"
              : "border-slate-300 text-slate-700 hover:bg-slate-50"
          }`}
        >
          👍 <span className="tabular-nums">{up}</span>
        </button>
        <button
          type="button"
          onClick={() => votar(-1)}
          disabled={votando}
          aria-pressed={miVoto === -1}
          aria-label="Ya no es correcto"
          title="Ya no es correcto"
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium disabled:opacity-60 ${
            miVoto === -1
              ? "border-amber-500 bg-amber-50 text-amber-800"
              : "border-slate-300 text-slate-700 hover:bg-slate-50"
          }`}
        >
          👎 <span className="tabular-nums">{down}</span>
        </button>
        <button
          type="button"
          onClick={() => setMostrarReporte((v) => !v)}
          className="ml-auto text-sm font-medium text-slate-500 hover:text-critica"
        >
          🚩 Reportar
        </button>
      </div>

      {mostrarReporte && (
        reporteEstado === "ok" ? (
          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            Gracias. Tu reporte ayuda a mantener la información limpia.
          </p>
        ) : (
          <form onSubmit={enviarReporte} className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">
              Reporta solo contenido falso, ofensivo o spam. Pedimos un teléfono
              como medida anti-abuso: se guarda cifrado (hash), nunca en claro, y
              solo evita que un bot reporte en masa.
            </p>
            <input
              type="tel"
              inputMode="tel"
              required
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Tu teléfono (no se publica)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base min-h-11"
            />
            <input
              type="text"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Motivo (opcional)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base min-h-11"
            />
            {/* honeypot anti-bot: oculto para humanos */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />
            {reporteError && (
              <p role="alert" className="text-sm font-medium text-critica">
                {reporteError}
              </p>
            )}
            <button
              type="submit"
              disabled={reporteEstado === "enviando"}
              className="min-h-10 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
            >
              {reporteEstado === "enviando" ? "Enviando…" : "Enviar reporte"}
            </button>
          </form>
        )
      )}
    </article>
  );
}
