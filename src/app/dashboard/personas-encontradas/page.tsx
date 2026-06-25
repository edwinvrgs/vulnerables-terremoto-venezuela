import Link from "next/link";
import { redirect } from "next/navigation";
import { FoundPersonCandidateCard } from "@/components/dashboard/FoundPersonCandidateCard";
import { FoundPersonsTable } from "@/components/dashboard/FoundPersonsTable";
import type { FoundPerson, FoundPersonCandidate } from "@/lib/found-persons/types";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function loadDashboardData() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: isCoordinator } = await supabase.rpc("is_coordinator", {
    user_id: user.id,
  });

  if (!isCoordinator) redirect("/");

  const [personsResult, candidatesResult] = await Promise.all([
    supabase
      .from("personas_encontradas")
      .select("id,nombre,apellido,nombre_completo,edad_aproximada,estado,municipio,ubicacion_texto,estado_hallazgo,confianza,estado_verificacion,notas_internas,created_at,updated_at")
      .eq("estado_verificacion", "confirmada")
      .order("updated_at", { ascending: false })
      .limit(100),
    supabase
      .from("candidatos_persona_encontrada")
      .select("id,plataforma,url,titulo,texto,nombre_detectado,ubicacion_detectada,score_confianza,estado_revision,expires_at,created_at")
      .eq("estado_revision", "pendiente")
      .gt("expires_at", new Date().toISOString())
      .order("score_confianza", { ascending: false })
      .limit(24),
  ]);

  return {
    persons: (personsResult.data ?? []) as FoundPerson[],
    candidates: (candidatesResult.data ?? []) as FoundPersonCandidate[],
    error: personsResult.error?.message ?? candidatesResult.error?.message ?? null,
  };
}

export default async function PersonasEncontradasPage() {
  const { persons, candidates, error } = await loadDashboardData();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link href="/" className="text-sm font-semibold text-brand-700 hover:text-brand-900">← Volver al inicio</Link>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Personas encontradas</h1>
            <p className="mt-2 max-w-3xl text-slate-600">
              Dashboard privado para revisar fuentes públicas y confirmar reportes de personas localizadas. Los candidatos no deben publicarse sin verificación humana.
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <strong>Regla operativa:</strong> confirmar identidad solo con fuente trazable y evidencia suficiente.
          </div>
        </header>

        {error && (
          <section className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            No se pudo leer la data. Verifica que <code>supabase/schema.sql</code> haya sido aplicado y que el usuario tenga permisos de coordinador. Detalle: {error}
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Confirmadas</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{persons.filter((p) => p.estado_verificacion === "confirmada").length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Pendientes</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{candidates.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Alta confianza</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{candidates.filter((c) => c.score_confianza >= 75).length}</p>
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Personas confirmadas</h2>
            <p className="text-sm text-slate-600">Solo debe contener reportes revisados por coordinadores.</p>
          </div>
          <FoundPersonsTable persons={persons} />
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Candidatos pendientes</h2>
            <p className="text-sm text-slate-600">Resultados detectados en fuentes públicas o cargados manualmente. Requieren revisión.</p>
          </div>
          {candidates.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">No hay candidatos pendientes.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {candidates.map((candidate) => <FoundPersonCandidateCard key={candidate.id} candidate={candidate} />)}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
