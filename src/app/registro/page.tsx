import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import RegistroSimplificado from "@/components/registro/RegistroSimplificado";

export const metadata: Metadata = {
  title: "Registrar damnificado",
  description:
    "Registra a una persona afectada por el terremoto para que reciba pronta atención de los coordinadores.",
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
          Registrar damnificado
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Registra a una persona para que reciba pronta atención. Solo necesitas el nombre y dónde está.
        </p>

        <div className="mt-6">
          <Suspense>
            <RegistroSimplificado />
          </Suspense>
        </div>
      </main>
    </>
  );
}
