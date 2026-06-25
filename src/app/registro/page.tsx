import type { Metadata } from "next";
import Link from "next/link";
import { ReportarPersonaForm } from "@/components/registro/ReportarPersonaForm";

export const metadata: Metadata = {
  title: "Reportar a una persona",
  description:
    "Comparte lo que sepas de una persona afectada por el terremoto. Cada dato ayuda a que alguien la reconozca.",
};

export default function RegistroPage() {
  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">
            ← Inicio
          </Link>
          <span className="text-sm font-bold text-brand-800">
            Ayuda Terremoto Venezuela
          </span>
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <h1 className="text-2xl font-bold text-slate-900">
          Reportar a una persona
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Comparte lo que sepas. Cada dato ayuda a que alguien la reconozca.
        </p>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <ReportarPersonaForm />
        </div>
      </main>
    </>
  );
}
