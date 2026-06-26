import Link from "next/link";
import { getEstadisticas, getMapa } from "@/lib/stats";
import { StatCard } from "@/components/landing/StatCard";
import { BarList, type BarItem } from "@/components/landing/BarList";
import { Acordeon } from "@/components/landing/Acordeon";
import MapaPublicoLazy from "@/components/mapa/MapaPublicoLazy";
import {
  CONDICIONES_MEDICAS,
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  NECESIDADES,
  labelFor,
  type Option,
} from "@/lib/constants";

export const revalidate = 60;

function toItems(rec: Record<string, number>, opts: readonly Option[]): BarItem[] {
  return Object.entries(rec)
    .map(([k, v]) => ({ label: labelFor(opts, k), value: v }))
    .sort((a, b) => b.value - a.value);
}

export default async function ResumenPage() {
  const [stats, puntos] = await Promise.all([getEstadisticas(), getMapa()]);

  const nf = (n: number) => n.toLocaleString("es-VE");
  const actualizado = new Date(stats.actualizado).toLocaleString("es-VE", {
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
          <nav className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Casos activos
            </Link>
            <Link
              href="/estructuras"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              Mapa de daños
            </Link>
            <Link
              href="/registro"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Registrar
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <Link href="/" className="text-sm font-semibold text-brand-700 hover:underline">
            ← Inicio
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Resumen de la situación</h1>
          <p className="mt-1 text-sm text-slate-500">
            Última actualización: {actualizado}. Los datos se refrescan automáticamente.
          </p>
        </div>

        <div className="space-y-3">
          <Acordeon titulo="Personas afectadas" defaultOpen>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <StatCard label="Reportes totales" value={nf(stats.total_reportes)} />
              <StatCard label="Personas afectadas" value={nf(stats.personas_afectadas)} />
              <StatCard label="En refugios" value={nf(stats.en_refugio)} />
            </div>
          </Acordeon>

          <Acordeon titulo="Situación crítica" defaultOpen>
            {stats.atrapados > 0 && (
              <div className="mb-4 rounded-xl border-2 border-red-400 bg-red-50 px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
                  Personas atrapadas bajo escombros
                </p>
                <p className="mt-1 text-4xl font-bold text-red-600">{nf(stats.atrapados)}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <StatCard label="Atrapados bajo escombros" value={nf(stats.atrapados)} accent="text-critica" />
              <StatCard label="En la calle" value={nf(stats.en_calle)} accent="text-urgente" />
              <StatCard label="Casos médicos críticos" value={nf(stats.casos_medicos_criticos)} accent="text-critica" />
              <StatCard label="Heridos graves" value={nf(stats.heridos_graves)} accent="text-critica" />
              <StatCard label="Niños afectados" value={nf(stats.ninos_afectados)} />
              <StatCard label="Adultos mayores" value={nf(stats.ancianos_afectados)} />
              <StatCard label="Con discapacidad" value={nf(stats.discapacidad_afectados)} />
            </div>
          </Acordeon>

          <Acordeon titulo="Refugio y vivienda">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid grid-cols-1 gap-4">
                <StatCard label="En refugios" value={nf(stats.en_refugio)} />
              </div>
              <BarList
                title="Daño en viviendas"
                items={toItems(stats.vivienda, CONDICION_VIVIENDA)}
                color="bg-urgente"
              />
            </div>
          </Acordeon>

          <Acordeon titulo="Alimentación y recursos">
            <div className="grid gap-4 md:grid-cols-2">
              <BarList
                title="Días de comida disponibles"
                items={toItems(stats.comida, DIAS_RESTANTES)}
                color="bg-brand-500"
              />
              <BarList
                title="Necesidades más solicitadas"
                items={toItems(stats.necesidades, NECESIDADES)}
                color="bg-brand-600"
              />
            </div>
          </Acordeon>

          <Acordeon titulo="Salud">
            <BarList
              title="Condiciones de salud reportadas"
              items={toItems(stats.condiciones_medicas_dist, CONDICIONES_MEDICAS)}
              color="bg-purple-500"
            />
          </Acordeon>
        </div>

        {/* Map */}
        <section className="mt-8">
          <h2 className="text-xl font-bold text-slate-900">Zonas afectadas</h2>
          <p className="mt-1 text-sm text-slate-600">
            Ubicaciones agregadas por sector. No se muestran direcciones exactas para proteger la privacidad.
          </p>
          <div className="mt-4">
            <MapaPublicoLazy puntos={puntos} />
          </div>
        </section>
      </main>
    </>
  );
}
