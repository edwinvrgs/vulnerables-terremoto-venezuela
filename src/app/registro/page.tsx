import type { Metadata } from "next";
import Link from "next/link";
import { RegistroWizard } from "@/components/registro/RegistroWizard";

export const metadata: Metadata = {
  title: "Reportar una víctima",
  description:
    "Reporta tu situación o la de un familiar afectado por el terremoto. Toma menos de 5 minutos.",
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
          Reportar una víctima
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Completa el formulario. Se guarda automáticamente en tu dispositivo
          por si pierdes la conexión.
        </p>

        <div className="mt-6">
          <RegistroWizard />
        </div>
      </main>
    </>
  );
}
