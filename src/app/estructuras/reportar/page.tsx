import type { Metadata } from "next";
import ReportarEstructuraForm from "@/components/estructuras/ReportarEstructuraForm";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Reportar daño en una estructura",
  description:
    "Reporta edificios dañados, vías bloqueadas o fallas de servicios. Sin registro; la comunidad lo valida.",
};

export default function ReportarEstructuraPage() {
  return (
    <>
      <Header backHref="/estructuras" hideNav />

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
