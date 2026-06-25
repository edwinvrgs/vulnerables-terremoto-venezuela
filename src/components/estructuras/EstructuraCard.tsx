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
import {
  CATEGORY_ICON,
  IconAlert,
  IconCheck,
  IconFlag,
  IconPin,
  IconThumbsDown,
  IconThumbsUp,
  IconX,
} from "./icons";

const CONFIANZA_STYLE: Record<string, string> = {
  confirmado: "bg-brand-50 text-brand-800 border-brand-200",
  reportado: "bg-amber-50 text-amber-800 border-amber-200",
  sin_verificar: "bg-slate-100 text-slate-600 border-slate-200",
};
const CONFIANZA_ICON: Record<string, (p: { size?: number }) => React.ReactElement> = {
  confirmado: IconCheck,
  reportado: IconAlert,
  sin_verificar: IconAlert,
};

export function EstructuraCard({
  estructura,
  selected,
  onFocus,
}: {
  estructura: Estructura;
  selected?: boolean;
  onFocus?: (id: string) => void;
}) {
  const [up, setUp] = useState(estructura.up_votos);
  const [down, setDown] = useState(estructura.down_votos);
  const [confianza, setConfianza] = useState(estructura.nivel_confianza);
  const [miVoto, setMiVoto] = useState<1 | -1 | undefined>(() => getVotoLocal(estructura.id));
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
  const CatIcon = CATEGORY_ICON[estructura.categoria] ?? IconAlert;
  const ConfIcon = CONFIANZA_ICON[confianza] ?? IconAlert;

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
    <article
      onMouseEnter={onFocus ? () => onFocus(estructura.id) : undefined}
      className={`overflow-hidden rounded-xl border bg-white transition-shadow ${
        selected ? "border-brand-400 ring-2 ring-brand-200" : "border-slate-200 hover:shadow-md"
      }`}
    >
      {/* franja de severidad */}
      <div className="flex">
        <span aria-hidden="true" className="w-1.5 flex-none" style={{ backgroundColor: color }} />
        <div className="min-w-0 flex-1 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-lg"
                style={{ backgroundColor: `${color}1a`, color }}
                aria-hidden="true"
              >
                <CatIcon size={20} />
              </span>
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-slate-900">{estructura.titulo}</h3>
                <p className="mt-0.5 text-sm text-slate-500">
                  {labelFor(CATEGORIA_ESTRUCTURA, estructura.categoria)}
                  {" · "}
                  <span style={{ color }} className="font-medium">{sevLabel}</span>
                  {estructura.estado_estructura
                    ? ` · ${labelFor(ESTADO_ESTRUCTURA, estructura.estado_estructura)}`
                    : ""}
                </p>
              </div>
            </div>
            <span
              title={NIVEL_CONFIANZA[confianza] ?? confianza}
              aria-label={NIVEL_CONFIANZA[confianza] ?? confianza}
              className={`inline-flex flex-none items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                CONFIANZA_STYLE[confianza] ?? CONFIANZA_STYLE.sin_verificar
              }`}
            >
              <ConfIcon size={13} />
              <span className="hidden sm:inline">{NIVEL_CONFIANZA[confianza] ?? confianza}</span>
            </span>
          </div>

          {estructura.descripcion && (
            <p className="mt-2 text-sm text-slate-700">{estructura.descripcion}</p>
          )}

          {(lugar || estructura.direccion) && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
              <IconPin size={14} className="mt-px flex-none text-slate-400" />
              <span>
                {estructura.direccion ? estructura.direccion : ""}
                {estructura.direccion && lugar ? " — " : ""}
                {lugar}
                {estructura.ubicacion_aproximada ? " (aproximada)" : ""}
              </span>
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
              aria-label={`Sigue vigente (${up} votos)`}
              title="Sigue vigente"
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-60 ${
                miVoto === 1
                  ? "border-brand-600 bg-brand-50 text-brand-800"
                  : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <IconThumbsUp size={16} />
              <span className="tabular-nums">{up}</span>
            </button>
            <button
              type="button"
              onClick={() => votar(-1)}
              disabled={votando}
              aria-pressed={miVoto === -1}
              aria-label={`Ya no es correcto (${down} votos)`}
              title="Ya no es correcto"
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-60 ${
                miVoto === -1
                  ? "border-amber-500 bg-amber-50 text-amber-800"
                  : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <IconThumbsDown size={16} />
              <span className="tabular-nums">{down}</span>
            </button>
            <button
              type="button"
              onClick={() => setMostrarReporte((v) => !v)}
              aria-expanded={mostrarReporte}
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-critica"
            >
              <IconFlag size={15} />
              Reportar
            </button>
          </div>

          {mostrarReporte &&
            (reporteEstado === "ok" ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
                <IconCheck size={16} />
                Gracias. Tu reporte ayuda a mantener la información limpia.
              </p>
            ) : (
              <form onSubmit={enviarReporte} className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    Reporta solo contenido falso, ofensivo o spam. Pedimos un teléfono como
                    medida anti-abuso: se guarda cifrado (hash), nunca en claro, y solo evita
                    que un bot reporte en masa.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMostrarReporte(false)}
                    aria-label="Cerrar"
                    className="flex-none cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                  >
                    <IconX size={16} />
                  </button>
                </div>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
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
                  className="min-h-10 cursor-pointer rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
                >
                  {reporteEstado === "enviando" ? "Enviando…" : "Enviar reporte"}
                </button>
              </form>
            ))}
        </div>
      </div>
    </article>
  );
}
