import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActualizarForm } from "@/components/actualizar/ActualizarForm";

export const metadata: Metadata = {
  title: "Actualizar mi reporte",
  description:
    "Actualiza el estado de tu caso usando tu cédula y número de caso.",
};

export default function ActualizarPage() {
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
          Actualizar mi reporte
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ingresa tu cédula y número de caso para actualizar la información de tu situación actual.
        </p>

        <div className="mt-6">
          <Suspense>
            <ActualizarForm />
          </Suspense>
        </div>
      </main>
    </>
  );
}
