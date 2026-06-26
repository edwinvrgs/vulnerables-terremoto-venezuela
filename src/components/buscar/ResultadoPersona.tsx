"use client";

import Link from "next/link";
import type { ResultadoBusqueda, ResultadoBot } from "@/app/api/buscar/route";
import { DONDE_ESTA, ESTADO_CASO, labelFor } from "@/lib/constants";

function FuenteBadge({ fuente }: { fuente: string }) {
  if (fuente === "bot") {
    return (
      <span className="rounded-full bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700">
        Hospital / Refugio
      </span>
    );
  }
  return (
    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
      Base de datos
    </span>
  );
}

export function ResultadoDB({ resultado }: { resultado: ResultadoBusqueda }) {
  const estadoCasoLabel = labelFor(ESTADO_CASO, resultado.estado_caso);
  const dondeEstaLabel = labelFor(DONDE_ESTA, resultado.donde_esta);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <FuenteBadge fuente="db" />
            <span className="text-xs text-slate-400">{resultado.numero_caso ?? "Sin número"}</span>
          </div>
          <h3 className="mt-1 text-base font-bold text-slate-900">{resultado.nombre_completo}</h3>
          {resultado.cedula && (
            <p className="text-xs text-slate-500">CI: {resultado.cedula}</p>
          )}
          <p className="mt-0.5 text-sm text-slate-600">
            {dondeEstaLabel || "Ubicación no registrada"}
            {resultado.municipio && <span className="text-slate-400"> · {resultado.municipio}{resultado.estado ? `, ${resultado.estado}` : ""}</span>}
          </p>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
          resultado.estado_caso === "atendido" || resultado.estado_caso === "cerrado"
            ? "border-green-200 bg-green-50 text-green-700"
            : resultado.prioridad >= 50
            ? "border-red-200 bg-red-50 text-red-700"
            : "border-slate-200 bg-slate-50 text-slate-600"
        }`}>
          {estadoCasoLabel}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          href={`/actualizar?id=${resultado.id}`}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Ver / Actualizar
        </Link>
      </div>
    </article>
  );
}

export function ResultadoBotCard({ resultado }: { resultado: ResultadoBot }) {
  const registrarParams = new URLSearchParams({
    bot_id: resultado.id,
    nombre: resultado.fullName,
    info: resultado.relevantInfo,
  });

  if (resultado.ya_registrado && resultado.damnificado_id) {
    return (
      <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm opacity-80">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <FuenteBadge fuente="bot" />
              <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                Ya registrado
              </span>
            </div>
            <h3 className="mt-1 text-base font-bold text-slate-900">{resultado.fullName}</h3>
            {resultado.relevantInfo && (
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{resultado.relevantInfo}</p>
            )}
            {resultado.sourceUrl && (
              <a
                href={resultado.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-xs text-purple-600 hover:underline"
              >
                Ver fuente →
              </a>
            )}
          </div>
        </div>
        <div className="mt-3">
          <Link
            href={`/actualizar?id=${resultado.damnificado_id}`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Ver registro
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex-1">
          <FuenteBadge fuente="bot" />
          <h3 className="mt-1 text-base font-bold text-slate-900">{resultado.fullName}</h3>
          {resultado.relevantInfo && (
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{resultado.relevantInfo}</p>
          )}
          {resultado.sourceUrl && (
            <a
              href={resultado.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs text-purple-600 hover:underline"
            >
              Ver fuente →
            </a>
          )}
        </div>
      </div>
      <div className="mt-3">
        <Link
          href={`/registro?${registrarParams.toString()}`}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Registrar persona
        </Link>
      </div>
    </article>
  );
}
