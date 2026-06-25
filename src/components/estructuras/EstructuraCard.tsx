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
  confirmado: "text-brand-700",
  reportado: "text-amber-700",
  sin_verificar: "text-slate-400",
};
const CONFIANZA_ICON: Record<string, (p: { size?: number }) => React.ReactElement> = {
  confirmado: IconCheck,
  reportado: IconAlert,
  sin_verificar: IconAlert,
};

export function EstructuraCard({
  estructura,
  selected,
  onSelect,
  index = 0,
}: {
  estructura: Estructura;
  selected?: boolean;
  onSelect?: (id: string) => void;
  index?: number;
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

  // El contador solo cambia cuando este usuario vota → el "bump" se activa
  // tras el primer voto, nunca al montar.
  const [haVotado, setHaVotado] = useState(false);
  const bumpClass = haVotado ? "est-bump" : "";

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
      setHaVotado(true);
      setVotoLocal(estructura.id, valor);
    } catch {
      /* el voto es best-effort */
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

  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <article
      data-estructura-id={estructura.id}
      onClick={onSelect ? () => onSelect(estructura.id) : undefined}
      aria-current={selected ? "true" : undefined}
      style={{ animationDelay: `${Math.min(index, 14) * 35}ms` }}
      className={`est-row-in relative cursor-pointer scroll-mt-2 border-l-2 px-4 py-3.5 transition-colors ${
        selected
          ? "border-l-brand-600 bg-brand-50/70"
          : "border-l-transparent hover:bg-slate-50"
      }`}
    >
      {/* meta superior: categoría + gravedad · confianza */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
          <CatIcon size={14} className="flex-none text-slate-400" />
          <span className="truncate font-medium uppercase tracking-wide">
            {labelFor(CATEGORIA_ESTRUCTURA, estructura.categoria)}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium" style={{ color }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
            {sevLabel}
          </span>
        </div>
        <span
          title={NIVEL_CONFIANZA[confianza] ?? confianza}
          className={`inline-flex flex-none items-center gap-1 text-xs font-medium ${
            CONFIANZA_STYLE[confianza] ?? CONFIANZA_STYLE.sin_verificar
          }`}
        >
          <ConfIcon size={13} />
          <span className="hidden lg:inline">{NIVEL_CONFIANZA[confianza] ?? confianza}</span>
        </span>
      </div>

      <h3 className="mt-1 leading-snug">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(estructura.id);
          }}
          className="cursor-pointer text-left font-semibold text-slate-900 transition-colors hover:text-brand-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          {estructura.titulo}
        </button>
      </h3>

      {estructura.estado_estructura && (
        <p className="mt-0.5 text-xs font-medium text-slate-500">
          {labelFor(ESTADO_ESTRUCTURA, estructura.estado_estructura)}
        </p>
      )}

      {estructura.descripcion && (
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{estructura.descripcion}</p>
      )}

      {estructura.foto_url && (
        <a
          href={estructura.foto_url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={stop}
          className="mt-2 block overflow-hidden rounded-lg border border-slate-200"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={estructura.foto_url}
            alt={`Foto del reporte: ${estructura.titulo}`}
            loading="lazy"
            className="h-36 w-full object-cover transition-transform duration-200 hover:scale-[1.03]"
          />
        </a>
      )}

      {(lugar || estructura.direccion) && (
        <p className="mt-1.5 flex items-start gap-1 text-xs text-slate-400">
          <IconPin size={13} className="mt-px flex-none" />
          <span className="line-clamp-1">
            {estructura.direccion ? estructura.direccion : ""}
            {estructura.direccion && lugar ? " — " : ""}
            {lugar}
            {estructura.ubicacion_aproximada ? " (aprox.)" : ""}
          </span>
        </p>
      )}

      {/* acciones */}
      <div className="mt-3 flex items-center gap-1.5" onClick={stop}>
        <button
          type="button"
          onClick={() => votar(1)}
          disabled={votando}
          aria-pressed={miVoto === 1}
          aria-label={`Sigue vigente (${up} a favor)`}
          title="Sigue vigente"
          className={`inline-flex h-8 min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2.5 text-sm font-medium tabular-nums transition active:scale-95 disabled:opacity-60 ${
            miVoto === 1
              ? "border-brand-600 bg-brand-50 text-brand-700"
              : "border-slate-200 text-slate-600 hover:bg-slate-100"
          }`}
        >
          <IconThumbsUp size={15} />
          <span key={up} className={bumpClass}>{up}</span>
        </button>
        <button
          type="button"
          onClick={() => votar(-1)}
          disabled={votando}
          aria-pressed={miVoto === -1}
          aria-label={`Ya no es correcto (${down} en contra)`}
          title="Ya no es correcto"
          className={`inline-flex h-8 min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2.5 text-sm font-medium tabular-nums transition active:scale-95 disabled:opacity-60 ${
            miVoto === -1
              ? "border-amber-500 bg-amber-50 text-amber-700"
              : "border-slate-200 text-slate-600 hover:bg-slate-100"
          }`}
        >
          <IconThumbsDown size={15} />
          <span key={down} className={bumpClass}>{down}</span>
        </button>
        <button
          type="button"
          onClick={() => setMostrarReporte((v) => !v)}
          aria-expanded={mostrarReporte}
          aria-label="Reportar este contenido"
          title="Reportar"
          className="ml-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-critica"
        >
          <IconFlag size={15} />
        </button>
      </div>

      {mostrarReporte &&
        (reporteEstado === "ok" ? (
          <p className="mt-2.5 inline-flex items-center gap-2 rounded-lg bg-brand-50 p-2.5 text-sm text-brand-800" onClick={stop}>
            <IconCheck size={16} />
            Gracias. Tu reporte ayuda a mantener la información limpia.
          </p>
        ) : (
          <form onSubmit={enviarReporte} onClick={stop} className="mt-2.5 space-y-2 rounded-lg bg-slate-50 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-slate-500">
                Reporta solo contenido falso, ofensivo o spam. El teléfono se guarda cifrado
                (hash), nunca en claro — solo evita que un bot reporte en masa.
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
    </article>
  );
}
