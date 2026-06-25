import type { FoundPersonCandidate } from "@/lib/found-persons/types";
import { StatusBadge } from "./StatusBadge";

export function FoundPersonCandidateCard({ candidate }: { candidate: FoundPersonCandidate }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{candidate.plataforma}</p>
          <h3 className="mt-1 font-semibold text-slate-900">{candidate.nombre_detectado ?? candidate.titulo ?? "Candidato sin nombre detectado"}</h3>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={candidate.estado_revision} />
          <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{candidate.score_confianza}/100</span>
        </div>
      </div>
      {candidate.ubicacion_detectada && <p className="mt-2 text-sm text-slate-600">Ubicación detectada: {candidate.ubicacion_detectada}</p>}
      {candidate.texto && <p className="mt-3 line-clamp-3 text-sm text-slate-700">{candidate.texto}</p>}
      <a className="mt-3 inline-flex text-sm font-semibold text-brand-700 hover:text-brand-900" href={candidate.url} target="_blank" rel="noreferrer">Abrir fuente original</a>
    </article>
  );
}
