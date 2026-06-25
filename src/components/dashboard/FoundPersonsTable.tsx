import type { FoundPerson } from "@/lib/found-persons/types";
import { StatusBadge } from "./StatusBadge";

export function FoundPersonsTable({ persons }: { persons: FoundPerson[] }) {
  if (persons.length === 0) {
    return <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">Aún no hay personas encontradas confirmadas.</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Persona</th>
              <th className="px-4 py-3">Ubicación</th>
              <th className="px-4 py-3">Hallazgo</th>
              <th className="px-4 py-3">Confianza</th>
              <th className="px-4 py-3">Verificación</th>
              <th className="px-4 py-3">Actualizado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {persons.map((person) => (
              <tr key={person.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{person.nombre_completo}</td>
                <td className="px-4 py-3 text-slate-600">{[person.estado, person.municipio, person.ubicacion_texto].filter(Boolean).join(" · ") || "—"}</td>
                <td className="px-4 py-3"><StatusBadge value={person.estado_hallazgo} /></td>
                <td className="px-4 py-3"><StatusBadge value={person.confianza} /></td>
                <td className="px-4 py-3"><StatusBadge value={person.estado_verificacion} /></td>
                <td className="px-4 py-3 text-slate-500">{new Date(person.updated_at).toLocaleString("es-VE")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
