import type { Metadata } from 'next'
import { Suspense } from 'react'
import RegistroSimplificado from '@/components/registro/RegistroSimplificado'
import { Header } from '@/components/Header'

export const metadata: Metadata = {
  title: 'Registrar damnificado',
  description:
    'Registra a una persona afectada por el terremoto para que reciba pronta atención de los coordinadores.',
}

export default function RegistroPage() {
  return (
    <>
      <Header backHref='/' hideNav />

      <main
        id='contenido'
        className='mx-auto w-full max-w-2xl flex-1 px-4 py-6'
      >
        <h1 className='text-2xl font-bold text-slate-900'>
          Registrar damnificado
        </h1>
        <p className='mt-1 text-sm text-slate-600'>
          Registra a una persona para que reciba pronta atención. Solo necesitas
          el nombre y dónde está.
        </p>

        <div className='mt-6'>
          <Suspense>
            <RegistroSimplificado />
          </Suspense>
        </div>
      </main>
    </>
  )
}
