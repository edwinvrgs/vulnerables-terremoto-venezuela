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
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
              Rescate y ayuda
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Casos registrados
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Casos registrados por comunidades afectadas. No incluye información sensible (cédula, teléfono, dirección exacta).
            </p>
          </div>
        </header>

        <DashboardCasos />
      </div>
    </>
  );
}
