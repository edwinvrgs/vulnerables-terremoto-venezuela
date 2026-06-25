import Link from "next/link";
import QRCode from "qrcode";
import { getEstadisticas, getMapa } from "@/lib/stats";
import { StatCard } from "@/components/landing/StatCard";
import { BarList, type BarItem } from "@/components/landing/BarList";
import CompartirEnlace from "@/components/CompartirEnlace";
import MapaPublicoLazy from "@/components/mapa/MapaPublicoLazy";
import {
  CONDICIONES_MEDICAS,
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  NECESIDADES,
  TIPO_EQUIPO,
  labelFor,
  type Option,
} from "@/lib/constants";

// Refresh the cached aggregates at most once a minute. This keeps the public
// read path off the database during traffic spikes (write path prioritized).
export const revalidate = 60;

function toItems(rec: Record<string, number>, opts: readonly Option[]): BarItem[] {
  return Object.entries(rec)
    .map(([k, v]) => ({ label: labelFor(opts, k), value: v }))
    .sort((a, b) => b.value - a.value);
}

export default async function Home() {
  const [stats, puntos] = await Promise.all([getEstadisticas(), getMapa()]);

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const registroUrl = `${site}/registro`;
  const qrSvg = await QRCode.toString(registroUrl, {
    type: "svg",
    margin: 1,
    width: 168,
  });

  const nf = (n: number) => n.toLocaleString("es-VE");
  const actualizado = new Date(stats.actualizado).toLocaleString("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <span className="font-bold text-brand-800">
            Ayuda Terremoto Venezuela
          </span>
          <nav className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Casos activos
            </Link>
            <Link
              href="/desaparecidos"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              Desaparecidos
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
              Reportar
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenido" className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-b from-brand-50 to-transparent">
          <div className="mx-auto max-w-6xl px-4 py-12 text-center sm:py-16">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Reporta y coordina la ayuda
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
              Si tú o un familiar resultaron afectados por el terremoto,
              repórtalo en menos de 5 minutos. Los coordinadores priorizan la
              ayuda según la urgencia de cada caso.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/registro"
                className="w-full rounded-xl bg-brand-600 px-6 py-3 text-center text-base font-semibold text-white shadow-sm hover:bg-brand-700 sm:w-auto"
              >
                Reportar una víctima
              </Link>
              <Link
                href="/actualizar"
                className="w-full rounded-xl border border-brand-300 px-6 py-3 text-center text-base font-semibold text-brand-700 hover:bg-brand-50 sm:w-auto"
              >
                Actualizar mi reporte
              </Link>
              <a
                href="#compartir"
                className="w-full rounded-xl border border-slate-300 px-6 py-3 text-center text-base font-semibold text-slate-600 hover:bg-slate-50 sm:w-auto"
              >
                Compartir el formulario
              </a>
              <Link
                href="/dashboard"
                className="w-full rounded-xl border border-slate-300 px-6 py-3 text-center text-base font-semibold text-slate-600 hover:bg-slate-50 sm:w-auto"
              >
                Acceso coordinadores
              </Link>
            </div>
          </div>
        </section>

        {/* Galería pública de personas desaparecidas */}
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:pt-14">
          <Link
            href="/desaparecidos"
            className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-brand-300 hover:shadow-md sm:flex-row sm:items-center sm:gap-6"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            </span>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-slate-900">Personas desaparecidas</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Fotos, edades y últimas ubicaciones de personas sin contacto. Revisa la lista
                o márcala como localizada si ya la encontraron.
              </p>
            </div>
            <span className="inline-flex flex-none items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white">
              Ver la lista
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </span>
          </Link>
        </section>

        {/* Mapa de daños — superficie pública de estructuras */}
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:pt-14">
          <Link
            href="/estructuras"
            className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-brand-300 hover:shadow-md sm:flex-row sm:items-center sm:gap-6"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </span>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-slate-900">Mapa de daños y estructuras</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Edificios dañados, vías bloqueadas y fallas de servicios reportados por la
                comunidad. Explora el mapa o reporta un daño que viste.
              </p>
            </div>
            <span className="inline-flex flex-none items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white">
              Ver el mapa
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </span>
          </Link>
        </section>

        {/* Counters */}
        <section
          aria-labelledby="stats-h"
          className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:pt-14"
        >
          <h2 id="stats-h" className="sr-only">
            Estadísticas generales
          </h2>
          {stats.atrapados > 0 && (
            <div className="mb-6 rounded-xl border-2 border-red-400 bg-red-50 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
                Personas atrapadas bajo escombros
              </p>
              <p className="mt-1 text-4xl font-bold text-red-600">
                {nf(stats.atrapados)}
              </p>
              <p className="mt-1 text-sm text-red-700">
                {stats.atrapados === 1
                  ? "reporte con personas atrapadas"
                  : "reportes con personas atrapadas"}{" "}
                — equipos de rescate prioricen estas ubicaciones!
              </p>
            </div>
          )}
          {/* Un único grid homogéneo: 9 tarjetas → 3×3 en desktop, todas del mismo tamaño */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <StatCard label="Reportes totales" value={nf(stats.total_reportes)} />
            <StatCard label="Personas afectadas" value={nf(stats.personas_afectadas)} />
            <StatCard label="En refugios" value={nf(stats.en_refugio)} />
            <StatCard label="En la calle" value={nf(stats.en_calle)} accent="text-urgente" />
            <StatCard
              label="Casos médicos críticos"
              value={nf(stats.casos_medicos_criticos)}
              accent="text-critica"
            />
            <StatCard label="Niños en grupos" value={nf(stats.ninos_afectados)} />
            <StatCard label="Adultos mayores" value={nf(stats.ancianos_afectados)} />
            <StatCard label="Con discapacidad" value={nf(stats.discapacidad_afectados)} />
            <StatCard label="Heridos graves" value={nf(stats.heridos_graves)} accent="text-critica" />
          </div>
          <p className="mt-5 text-xs text-slate-500">
            Datos actualizados: {actualizado}. Recarga la página para ver los más
            recientes.
          </p>
        </section>

        {/* Map */}
        <section
          aria-labelledby="mapa-h"
          className="mx-auto max-w-6xl px-4 py-8"
        >
          <h2 id="mapa-h" className="text-xl font-bold text-slate-900">
            Zonas afectadas
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Ubicaciones agregadas por sector. No se muestran direcciones exactas
            para proteger la privacidad de las personas.
          </p>
          <div className="mt-4">
            <MapaPublicoLazy puntos={puntos} />
          </div>
        </section>

        {/* Charts */}
        <section
          aria-labelledby="charts-h"
          className="mx-auto max-w-6xl px-4 py-8"
        >
          <h2 id="charts-h" className="text-xl font-bold text-slate-900">
            Panorama de necesidades
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <BarList
              title="Daño en viviendas"
              items={toItems(stats.vivienda, CONDICION_VIVIENDA)}
              color="bg-urgente"
            />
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
            <BarList
              title="Condiciones de salud reportadas"
              items={toItems(stats.condiciones_medicas_dist, CONDICIONES_MEDICAS)}
              color="bg-purple-500"
            />
            <BarList
              title="Equipos médicos necesarios"
              items={toItems(stats.equipos_medicos_dist, TIPO_EQUIPO)}
              color="bg-orange-500"
            />
          </div>
        </section>

        {/* Share */}
        <section
          id="compartir"
          aria-labelledby="share-h"
          className="border-t border-slate-200 bg-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-10">
            <h2 id="share-h" className="text-xl font-bold text-slate-900">
              Comparte el formulario
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ayuda a que más personas reporten su situación. Comparte el enlace
              o el código QR.
            </p>
            <div className="mt-6 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <div
                role="img"
                aria-label="Código QR que abre el formulario de reporte"
                className="rounded-xl border border-slate-200 bg-white p-3"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <div className="w-full max-w-md flex-1">
                <CompartirEnlace url={registroUrl} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-500">
          <p>
            Esta página pública no muestra información personal de las víctimas.
          </p>
          <p className="mt-2">
            Plataforma de ayuda independiente · Hecho con y para la comunidad.
          </p>
          <p className="mt-2">
            ¿Problemas o sugerencias?{" "}
            <a
              href="mailto:jesusareyesv.ve@gmail.com"
              className="font-medium text-brand-700 hover:underline"
            >
              jesusareyesv.ve@gmail.com
            </a>
          </p>
          <p className="mt-2">
            ¿Quieres colaborar en el desarrollo de esta app?{" "}
            <a
              href="https://github.com/jesusareyesv/vulnerables-terremoto-venezuela"
              className="font-medium text-brand-700 hover:underline"
            >
              Repo de GitHub
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}
