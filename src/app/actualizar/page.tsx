import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { ActualizarForm } from '@/components/actualizar/ActualizarForm'
import { Header } from '@/components/Header'

export const metadata: Metadata = {
  title: 'Actualizar mi reporte',
  description:
    'Actualiza el estado de tu caso usando tu cédula y número de caso.',
}

export default function ActualizarPage() {
  return (
    <>
      <Header backHref='/' hideNav />

      <main
        id='contenido'
        className='mx-auto w-full max-w-2xl flex-1 px-4 py-6'
      >
        <h1 className='text-2xl font-bold text-slate-900'>
          Actualizar mi reporte
        </h1>
        <p className='mt-1 text-sm text-slate-600'>
          Ingresa tu cédula y número de caso para actualizar la información de
          tu situación actual.
        </p>

        <div className='mt-6'>
          <Suspense>
            <ActualizarForm />
          </Suspense>
        </div>
      </main>
    </>
  )
}
