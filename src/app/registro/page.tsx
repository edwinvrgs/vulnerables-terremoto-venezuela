import type { Metadata } from "next";
import { RegistroWizard } from "@/components/registro/RegistroWizard";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Reportar una víctima",
  description:
    "Reporta tu situación o la de un familiar afectado por el terremoto. Toma menos de 5 minutos.",
};

export default function RegistroPage() {
  return (
    <>
      <Header backHref="/" hideNav />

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
