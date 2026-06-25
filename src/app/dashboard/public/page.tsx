import type { Metadata } from "next";
import Link from "next/link";
import { DashboardPublico } from "@/components/dashboard/DashboardPublico";

export const metadata: Metadata = {
  title: "Dashboard público — Casos activos",
  description:
    "Lista pública de casos de ayuda a víctimas del terremoto en Venezuela. Información anonimizada para coordinar rescates.",
};

export default function DashboardPublicoPage() {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">
            ← Inicio
          </Link>
          <p className="mt-2 text-sm font-semibold uppercase tracking-wide text-brand-700">
            Rescate y ayuda
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Dashboard público
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Casos registrados por comunidades afectadas. Esta vista es pública y
            no incluye información sensible (cédula, teléfono, dirección exacta).
            Los coordinadores pueden{" "}
            <Link href="/dashboard" className="font-semibold text-brand-700 underline">
              iniciar sesión
            </Link>{" "}
            para acceder a los datos completos.
          </p>
        </div>
      </header>

      <DashboardPublico />
    </div>
  );
}
