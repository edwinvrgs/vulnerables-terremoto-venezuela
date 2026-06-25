import Link from "next/link";
import type { Metadata } from "next";
import ReportarEstructuraForm from "@/components/estructuras/ReportarEstructuraForm";

export const metadata: Metadata = {
  title: "Reportar daño en una estructura",
  description:
    "Reporta edificios dañados, vías bloqueadas o fallas de servicios. Sin registro; la comunidad lo valida.",
};

export default function ReportarEstructuraPage() {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/estructuras" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            ← Volver al mapa
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        <h1 className="text-2xl font-bold text-slate-900">Reportar un daño</h1>
        <p className="mt-1 text-sm text-slate-600">
          Edificios con daños, vías bloqueadas o fallas de servicios. No pedimos
          datos personales: marca el lugar en el mapa y describe qué viste.
        </p>
        <div className="mt-6">
          <ReportarEstructuraForm />
        </div>
      </main>
    </>
  );
}
