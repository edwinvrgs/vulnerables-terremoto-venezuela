import Link from 'next/link'
import QRCode from 'qrcode'
import { getEstadisticas } from '@/lib/stats'
import CompartirEnlace from '@/components/CompartirEnlace'
import BuscadorDamnificados from '@/components/buscar/BuscadorDamnificados'

export const revalidate = 60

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
      <header className='sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur'>
        <div className='mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3'>
          <span className='font-bold text-brand-800'>
            Ayuda Terremoto Venezuela
          </span>
          <nav className='flex items-center gap-2'>
            <Link
              href='/estructuras'
              className='rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50'
            >
              Mapa de daños
            </Link>
            <Link
              href='/resumen'
              className='rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50'
            >
              Resumen
            </Link>
            <Link
              href='/dashboard'
              className='rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50'
            >
              Casos activos
            </Link>
            <Link
              href='/registro'
              className='rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700'
            >
              Registrar
            </Link>
          </nav>
        </div>
      </header>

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
        <section className='bg-gradient-to-b from-brand-50 to-transparent'>
          <div className='mx-auto max-w-6xl px-4 py-10 sm:py-14 text-center'>
            <h1 className='text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl'>
              Busca a un damnificado
            </h1>
            <p className='mx-auto mt-3 max-w-xl text-base text-slate-600 sm:text-lg'>
              Busca por nombre o cédula y llena la información asociada para que
              reciba pronta atención. Si no aparece, crea un nuevo registro.
            </p>

            <div className='mt-8'>
              <BuscadorDamnificados />
            </div>
          </div>
        </section>

        {/* Quick stats strip */}
        <section className='border-t border-slate-100 bg-white'>
          <div className='mx-auto max-w-6xl px-4 py-5'>
            <div className='flex flex-wrap items-center justify-between gap-4'>
              <div className='flex flex-wrap gap-6 text-sm'>
                <span className='text-slate-600'>
                  <strong className='text-slate-900'>
                    {nf(stats.total_reportes)}
                  </strong>{' '}
                  registros
                </span>
                <span className='text-slate-600'>
                  <strong className='text-slate-900'>
                    {nf(stats.en_refugio)}
                  </strong>{' '}
                  en refugios
                </span>
                <span className='text-slate-600'>
                  <strong
                    className={
                      stats.heridos_graves > 0
                        ? 'text-red-600'
                        : 'text-slate-900'
                    }
                  >
                    {nf(stats.heridos_graves)}
                  </strong>{' '}
                  heridos graves
                </span>
              </div>
              <Link
                href='/resumen'
                className='text-sm font-semibold text-brand-700 hover:underline'
              >
                Ver estadísticas completas →
              </Link>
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
            <div className='mt-6 flex flex-col items-start gap-6 sm:flex-row sm:items-center'>
              <div
                role='img'
                aria-label='Código QR que abre el formulario de registro'
                className='rounded-xl border border-slate-200 bg-white p-3'
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <div className='w-full max-w-md flex-1'>
                <CompartirEnlace url={registroUrl} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className='border-t border-slate-200 bg-slate-50'>
        <div className='mx-auto max-w-6xl px-4 py-8 text-sm text-slate-500'>
          <p>
            Esta página pública no muestra información personal de las víctimas.
          </p>
          <p className='mt-2'>
            Plataforma de ayuda independiente · Hecho con y para la comunidad.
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
      </footer>
    </>
  )
}
