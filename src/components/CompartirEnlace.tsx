"use client";

import { useState } from "react";

export default function CompartirEnlace({ url }: { url: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* clipboard unavailable — the input is selectable as a fallback */
    }
  }

  async function compartir() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: "Ayuda Terremoto Venezuela",
          text: "Reporta tu situación o la de un familiar afectado por el terremoto.",
          url,
        });
      } catch {
        /* user cancelled */
      }
    } else {
      copiar();
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={url}
          aria-label="Enlace del formulario de reporte"
          onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700"
        />
        <button
          type="button"
          onClick={copiar}
          className="shrink-0 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {copiado ? "¡Copiado!" : "Copiar enlace"}
        </button>
      </div>
      <button
        type="button"
        onClick={compartir}
        className="w-full rounded-lg border border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 sm:w-auto"
      >
        Compartir…
      </button>
    </div>
  );
}
