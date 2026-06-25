import type { PublicFoundPerson } from "@/lib/found-persons/public";

const STATUS_LABELS: Record<string, string> = {
  encontrada: "Encontrada",
  con_vida: "Con vida",
  en_refugio: "En refugio",
  hospitalizada: "Hospitalizada",
  fallecida_confirmada: "Fallecida confirmada",
};

const CONFIDENCE_LABELS: Record<string, string> = {
  baja: "Fuente única",
  media: "Verificación media",
  alta: "Alta confianza",
};

function badgeClass(value: string) {
  if (value === "alta" || value === "encontrada" || value === "con_vida") {
    return "bg-emerald-50 text-emerald-800 ring-emerald-200";
  }
  if (value === "media" || value === "en_refugio" || value === "hospitalizada") {
    return "bg-amber-50 text-amber-800 ring-amber-200";
  }
  return "bg-slate-100 text-slate-700 ring-slate-200";
}

function Badge({ value, labels = {} }: { value: string; labels?: Record<string, string> }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ring-1 ${badgeClass(value)}`}>
      {labels[value] ?? value.replaceAll("_", " ")}
    </span>
  );
}

export function PublicFoundPersonsTable({ persons }: { persons: PublicFoundPerson[] }) {
  if (persons.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
        Aún no hay personas encontradas confirmadas para mostrar públicamente.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Persona</th>
              <th className="px-4 py-3">Ubicación reportada</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Confianza</th>
              <th className="px-4 py-3">Fuente</th>
              <th className="px-4 py-3">Actualizado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {persons.map((person) => (
              <tr key={`${person.nombre_completo}-${person.actualizado}`}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{person.nombre_completo}</p>
                  {person.edad_aproximada !== null && (
                    <p className="text-xs text-slate-500">Edad aprox.: {person.edad_aproximada}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {[person.estado, person.municipio, person.ubicacion_texto].filter(Boolean).join(" · ") || "—"}
                </td>
                <td className="px-4 py-3"><Badge value={person.estado_hallazgo} labels={STATUS_LABELS} /></td>
                <td className="px-4 py-3"><Badge value={person.confianza} labels={CONFIDENCE_LABELS} /></td>
                <td className="px-4 py-3">
                  {person.fuente_url ? (
                    <a className="font-semibold text-brand-700 hover:text-brand-900" href={person.fuente_url} target="_blank" rel="noreferrer">
                      {person.fuente_plataforma ?? "fuente"}
                    </a>
                  ) : "—"}
                </td>
                <td className="px-4 py-3 text-slate-500">{new Date(person.actualizado).toLocaleString("es-VE")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
