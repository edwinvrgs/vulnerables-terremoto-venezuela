import Link from 'next/link'
import QRCode from 'qrcode'
import { getEstadisticas } from '@/lib/stats'
import CompartirEnlace from '@/components/CompartirEnlace'
import BuscadorDamnificados from '@/components/buscar/BuscadorDamnificados'
import { Header } from '@/components/Header'

export const revalidate = 60

const COLABORADORES = [
  { username: 'jesusareyesv' },
  { username: 'edwinvrgs' },
  { username: 'ohernandezdev' },
  { username: 'restropio-cmyk' },
  { username: 'rjchirinos' },
  { username: 'Vctorqui' },
]

export default async function Home() {
  const stats = await getEstadisticas()

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  const registroUrl = `${site}/registro`
  const qrSvg = await QRCode.toString(registroUrl, {
    type: 'svg',
    margin: 1,
    width: 168,
  })

  const nf = (n: number) => n.toLocaleString('es-VE')

  return (
    <>
      <Header />

      <main id='contenido' className='flex-1'>
        {/* Atrapados alert */}
        {stats.atrapados > 0 && (
          <div className='border-b-2 border-red-400 bg-red-50 px-4 py-3 text-center'>
            <p className='text-sm font-bold text-red-700'>
              {nf(stats.atrapados)}{' '}
              {stats.atrapados === 1
                ? 'persona reportada'
                : 'personas reportadas'}{' '}
              atrapada{stats.atrapados === 1 ? '' : 's'} bajo escombros —
              equipos de rescate prioricen estas ubicaciones
            </p>
          </div>
        )}

        {/* Hero + Search */}
        <section className="relative overflow-hidden bg-white py-10 sm:py-14">
          <div className="absolute inset-0">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4">
              <div className="h-30 rounded-[2rem] border border-yellow-200 bg-gradient-to-r from-yellow-100 via-yellow-50 to-amber-100/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:h-34" />
              <div className="relative h-30 rounded-[2rem] border border-sky-200 bg-gradient-to-r from-sky-300/85 via-sky-200/75 to-blue-300/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] sm:h-34">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 26"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 top-1/2 h-16 w-full -translate-y-1/2 text-white/90 sm:h-20"
                >
                  {[
                    { x: 6, y: 17.8 },
                    { x: 18.5, y: 15.6 },
                    { x: 31, y: 13.5 },
                    { x: 43.5, y: 11.9 },
                    { x: 56.5, y: 11.9 },
                    { x: 69, y: 13.5 },
                    { x: 81.5, y: 15.6 },
                    { x: 94, y: 17.8 },
                  ].map((star, index) => (
                    <path
                      key={index}
                      d={`M ${star.x} ${star.y - 1.9} L ${star.x + 0.55} ${star.y - 0.55} L ${star.x + 1.9} ${star.y} L ${star.x + 0.55} ${star.y + 0.55} L ${star.x} ${star.y + 1.9} L ${star.x - 0.55} ${star.y + 0.55} L ${star.x - 1.9} ${star.y} L ${star.x - 0.55} ${star.y - 0.55} Z`}
                      fill="currentColor"
                    />
                  ))}
                </svg>
              </div>
              <div className="h-30 rounded-[2rem] border border-rose-200 bg-gradient-to-r from-rose-100/85 via-red-50 to-red-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:h-34" />
            </div>
          </div>
          <div className="absolute inset-0 bg-white/50" />

          <div className="relative z-10 mx-auto max-w-6xl px-4 text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Busca a un damnificado
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Busca por nombre o cédula y llena la información asociada para que
              reciba pronta atención. Si no aparece, crea un nuevo registro.
            </p>

            <div className="mt-8 max-w-2xl mx-auto">
              <BuscadorDamnificados />
            </div>
          </div>
        </section>

        {/* Quick stats strip */}
        <section className='border-t border-slate-100 bg-white'>
          <div className='mx-auto max-w-6xl px-4 py-5'>
            <div className='flex flex-wrap items-center justify-between gap-5'>
              <div className='grid min-w-0 flex-1 gap-3 sm:grid-cols-3'>
                <div className='rounded-lg border border-slate-200 bg-slate-50 px-4 py-3'>
                  <p className='text-[11px] font-semibold uppercase tracking-wide text-slate-500'>
                    Reportes
                  </p>
                  <p className='mt-1 text-lg font-bold text-slate-900'>
                    {nf(stats.total_reportes)}
                  </p>
                  <p className='text-sm text-slate-600'>registros reportados</p>
                </div>
                <div className='rounded-lg border border-lime-100 bg-gradient-to-r from-lime-50/70 to-yellow-50/75 px-4 py-3'>
                  <p className='text-[11px] font-semibold uppercase tracking-wide text-lime-700'>
                    Refugios
                  </p>
                  <p className='mt-1 text-lg font-bold text-lime-800'>
                    {nf(stats.en_refugio)}
                  </p>
                  <p className='text-sm text-lime-700'>personas en resguardo</p>
                </div>
                <div className='rounded-lg border border-red-100 bg-gradient-to-r from-red-50/70 to-rose-50/75 px-4 py-3'>
                  <p className='text-[11px] font-semibold uppercase tracking-wide text-red-600'>
                    Prioridad médica
                  </p>
                  <p className='mt-1 text-lg font-bold text-red-600'>
                    {nf(stats.heridos_graves)}
                  </p>
                  <p className='text-sm text-red-600'>heridos graves</p>
                </div>
              </div>
            </div>
            <div className='mt-2'>
              <Link
                href='/resumen'
                className='shrink-0 text-sm font-semibold text-brand-700 hover:underline'
              >
                Ver estadísticas completas →
              </Link>
            </div>
          </div>
        </section>

        {/* Quick stats strip */}
        <section className='border-t border-slate-100 bg-white'>
          <div className='mx-auto max-w-6xl px-4 py-5'>
            <div className='flex flex-col gap-3 mt-3'>
              <a
                href='https://venezuela.tiltely.com/'
                target='_blank'
                rel='noopener noreferrer'
                className='flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm hover:bg-slate-100'
              >
                <div>
                  <p className='font-semibold text-slate-800'>Información sobre el terremoto</p>
                  <p className='text-xs text-slate-500'>Recursos, páginas de ayuda y más en venezuela.tiltely.com</p>
                </div>
                <span className='ml-3 shrink-0 text-slate-400'>→</span>
              </a>
              <div className='rounded-lg border border-purple-200 bg-purple-50/40 px-4 py-3 text-sm'>
                <p className='font-semibold text-slate-800'>Bot de personas encontradas</p>
                <p className='mt-0.5 text-xs text-slate-500'>Fuente de los reportes de hospitales y refugios que aparecen en la búsqueda</p>
                <div className='mt-2 flex flex-wrap gap-3'>
                  <a
                    href='https://t.me/encontrados_ve_bot'
                    target='_blank'
                    rel='noopener noreferrer'
                    className='text-xs font-semibold text-purple-700 hover:underline'
                  >
                    @encontrados_ve_bot en Telegram →
                  </a>
                  <a
                    href='https://github.com/edwinvrgs/found-people-ve-bot'
                    target='_blank'
                    rel='noopener noreferrer'
                    className='text-xs font-semibold text-slate-600 hover:underline'
                  >
                    Código fuente en GitHub →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Share */}
        <section
          id='compartir'
          aria-labelledby='share-h'
          className='border-t border-slate-200 bg-white'
        >
          <div className='mx-auto max-w-6xl px-4 py-10'>
            <h2 id='share-h' className='text-xl font-bold text-slate-900'>
              Comparte el formulario
            </h2>
            <p className='mt-1 text-sm text-slate-600'>
              Ayuda a que más personas registren a damnificados. Comparte el
              enlace o el código QR.
            </p>
            <div className='mt-6'>
              <CompartirEnlace url={registroUrl} qrSvg={qrSvg} />
            </div>
          </div>
        </section>
      </main>

      <footer className='border-t border-slate-200 bg-slate-50'>
        <div className='mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-start sm:justify-between'>
          <div>
            <p>
              Esta página pública no muestra información personal de las
              víctimas.
            </p>
            <p className='mt-2'>
              Plataforma de ayuda independiente · Hecho con y para la
              comunidad.
            </p>
            <p className='mt-2'>
              ¿Problemas o sugerencias?{' '}
              <a
                href='mailto:jesusareyesv.ve@gmail.com'
                className='font-medium text-brand-700 hover:underline'
              >
                jesusareyesv.ve@gmail.com
              </a>
            </p>
          </div>
          <div className='shrink-0'>
            <p className='mb-3 font-medium text-slate-600'>Colaboradores</p>
            <div className='flex gap-2'>
              {COLABORADORES.map(({ username }) => (
                <a
                  key={username}
                  href={`https://github.com/${username}`}
                  target='_blank'
                  rel='noopener noreferrer'
                  title={username}
                  className='block transition-opacity hover:opacity-80'
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://github.com/${username}.png?size=80`}
                    alt={username}
                    width={40}
                    height={40}
                    className='rounded-full ring-2 ring-white'
                  />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
