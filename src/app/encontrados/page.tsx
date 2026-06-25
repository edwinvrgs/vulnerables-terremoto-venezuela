import Link from "next/link";
import { PublicFoundPersonsTable } from "@/components/encontrados/PublicFoundPersonsTable";
import { getPersonasEncontradasPublicas } from "@/lib/found-persons/public";

export const revalidate = 60;

export default async function EncontradosPage() {
  const persons = await getPersonasEncontradasPublicas();
  const actualizado = new Date().toLocaleString("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="font-bold text-brand-800">
            Ayuda Terremoto Venezuela
          </Link>
          <Link
            href="/registro"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Reportar
          </Link>
        </div>
      </header>

      <main id="contenido" className="min-h-screen bg-slate-50">
        <section className="bg-gradient-to-b from-brand-50 to-transparent">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
            <Link href="/" className="text-sm font-semibold text-brand-700 hover:text-brand-900">
              ← Volver al inicio
            </Link>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                  Personas encontradas
                </h1>
                <p className="mt-4 max-w-3xl text-lg text-slate-600">
                  Lista pública de personas localizadas con revisión humana. La información se muestra con fuente trazable y puede actualizarse a medida que coordinadores verifican nuevos reportes.
                </p>
              </div>
              <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                <p className="font-semibold">Información sensible</p>
                <p className="mt-2">
                  Esta página solo muestra reportes confirmados. Si ves un error o tienes una fuente mejor, contacta a los coordinadores antes de difundir.
                </p>
              </aside>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl space-y-4 px-4 py-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Confirmados públicamente</h2>
              <p className="text-sm text-slate-600">{persons.length} registros · actualizado {actualizado}</p>
            </div>
            <Link href="/registro" className="text-sm font-semibold text-brand-700 hover:text-brand-900">
              Reportar o actualizar información →
            </Link>
          </div>
          <PublicFoundPersonsTable persons={persons} />
        </section>
      </main>
    </>
  );
}
