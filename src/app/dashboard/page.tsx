import type { Metadata } from "next";
import { DashboardCasos } from "@/components/dashboard/DashboardCasos";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Casos activos",
  description:
    "Lista de casos de ayuda a víctimas del terremoto en Venezuela.",
};

export default function DashboardPage() {
  return (
    <>
      <Header />
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <header className="mb-6 rounded-[1.75rem] border border-slate-200 bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(240,249,255,0.96)_100%)] px-6 py-6 shadow-sm">
          <div className="max-w-4xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
              Rescate y ayuda
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Casos registrados
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Casos registrados por comunidades afectadas. No incluye información sensible (cédula, teléfono, dirección exacta).
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
              <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-red-700">
                Prioriza atrapados y heridos graves
              </span>
              <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-700">
                Ubicaciones públicas aproximadas
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700">
                Exportación rápida para coordinación
              </span>
            </div>
          </div>
        </header>

        <DashboardCasos />
      </div>
    </>
  );
}
