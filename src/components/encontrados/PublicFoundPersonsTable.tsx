import type { PublicFoundPerson } from "@/lib/found-persons/types";

export function PublicFoundPersonsTable({ persons }: { persons: PublicFoundPerson[] }) {
  if (persons.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
        Aún no hay personas encontradas para mostrar.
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
              <th className="px-4 py-3">Información relevante</th>
              <th className="px-4 py-3">Fuente</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {persons.map((person) => (
              <tr key={`${person.fuente_url}-${person.nombre_completo}`}>
                <td className="px-4 py-3 font-semibold text-slate-900">{person.nombre_completo}</td>
                <td className="max-w-2xl px-4 py-3 text-slate-600">{person.informacion_relevante ?? "—"}</td>
                <td className="px-4 py-3">
                  <a className="font-semibold text-brand-700 hover:text-brand-900" href={person.fuente_url} target="_blank" rel="noreferrer">
                    Abrir fuente
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
