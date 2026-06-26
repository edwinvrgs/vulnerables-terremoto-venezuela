import type { Metadata } from "next";
import Link from "next/link";
import { GaleriaDesaparecidos } from "@/components/desaparecidos/GaleriaDesaparecidos";

export const metadata: Metadata = {
  title: "Personas desaparecidas",
  description:
    "Galería pública de personas reportadas sin contacto tras el terremoto. Ayuda a reconocerlas o marca a quienes ya fueron localizadas.",
};

export default function DesaparecidosPage() {
  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">
            ← Inicio
          </Link>
          <span className="text-sm font-bold text-brand-800">
            Damnificados Terremoto Venezuela
          </span>
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Personas desaparecidas</h1>
            <p className="mt-1 text-sm text-slate-600">
              Cada dato ayuda a que alguien la reconozca. Si la viste, márcala como localizada.
            </p>
          </div>
          <Link
            href="/registro"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            Reportar a una persona
          </Link>
        </div>

        <div className="mt-6">
          <GaleriaDesaparecidos />
        </div>
      </main>
    </>
  );
}
