"use client";

import Link from "next/link";

export function Confirmacion({
  numeroCaso,
  offline,
}: {
  numeroCaso: string;
  offline: boolean;
}) {
  return (
    <div className="space-y-5 text-center">
      <div className="text-5xl" aria-hidden="true">
        {offline ? "📥" : "✅"}
      </div>
      <h2 className="text-2xl font-bold text-slate-900">
        {offline ? "Reporte guardado" : "¡Reporte enviado!"}
      </h2>
      <p className="mx-auto max-w-md text-slate-600">
        {offline
          ? "Tu reporte está guardado en este dispositivo y se enviará automáticamente cuando tengas conexión a internet."
          : "Gracias. Un coordinador revisará tu caso y priorizará la ayuda según la urgencia."}
      </p>

      <div className="mx-auto max-w-sm rounded-xl border-2 border-brand-200 bg-brand-50 p-4">
        <p className="text-sm text-slate-600">Tu número de caso</p>
        <p className="text-2xl font-bold tracking-wide text-brand-800">
          {numeroCaso}
        </p>
      </div>

      <p className="mx-auto max-w-md text-sm font-medium text-urgente">
        📸 Guarda este número (toma una captura de pantalla). Lo necesitarás
        junto con tu cédula para actualizar tu reporte más adelante.
      </p>

      <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
        <Link
          href="/"
          className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Volver al inicio
        </Link>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-11 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Reportar otro caso
        </button>
      </div>

      {!offline && (
        <p className="text-xs text-slate-500">
          ¿Tu situación cambió?{" "}
          <Link href="/actualizar" className="font-medium text-brand-700 hover:underline">
            Actualiza tu reporte
          </Link>{" "}
          en cualquier momento con tu cédula y este número de caso.
        </p>
      )}
    </div>
  );
}
