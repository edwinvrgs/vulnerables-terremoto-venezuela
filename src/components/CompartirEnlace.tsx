"use client";

import { useState } from "react";

type CompartirEnlaceProps = {
  url: string;
  qrSvg: string;
};

export default function CompartirEnlace({ url, qrSvg }: CompartirEnlaceProps) {
  const [copiado, setCopiado] = useState(false);
  const [descargado, setDescargado] = useState(false);
  const [qrCompartido, setQrCompartido] = useState(false);

  function marcarQrCompartido() {
    setQrCompartido(true);
    setTimeout(() => setQrCompartido(false), 2000);
  }

  function crearQrFile() {
    const blob = new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" });
    return new File([blob], "qr-registro-terremoto-venezuela.svg", {
      type: "image/svg+xml",
    });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* clipboard unavailable — the input is selectable as a fallback */
    }
  }

  function descargarQr() {
    const blob = new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "qr-registro-terremoto-venezuela.svg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
    setDescargado(true);
    setTimeout(() => setDescargado(false), 2000);
  }

  async function compartir() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: "Damnificados Terremoto Venezuela",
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

  async function compartirQr() {
    if (typeof navigator === "undefined") {
      return;
    }

    try {
      const file = crearQrFile();
      if ("canShare" in navigator && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "QR del formulario de ayuda",
          text: "Escanea este QR para abrir el formulario de reporte.",
          files: [file],
        });
        marcarQrCompartido();
        return;
      }
    } catch {
      return;
    }

    await compartir();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-center">
      <div className="w-full rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-center lg:text-left">
        <div
          role="img"
          aria-label="Código QR que abre el formulario de registro"
          className="mx-auto overflow-hidden rounded-lg border border-slate-200 bg-white p-3 shadow-sm lg:mx-0"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <p className="mt-3 text-sm font-semibold text-slate-800">
          Escanea para abrir el formulario en el teléfono
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Útil para voluntarios en terreno y puntos de atención.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={descargarQr}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {descargado ? "QR descargado" : "Descargar QR"}
          </button>
          <button
            type="button"
            onClick={compartirQr}
            className="rounded-lg border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
          >
            {qrCompartido ? "QR compartido" : "Compartir QR"}
          </button>
        </div>
      </div>

      <div className="w-full rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Difusión
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Copia el enlace, compártelo por WhatsApp o envía el QR como imagen
          para que otras personas puedan registrar casos desde su móvil.
        </p>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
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

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={compartir}
            className="rounded-lg border border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
          >
            Compartir enlace
          </button>
          <button
            type="button"
            onClick={compartirQr}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {qrCompartido ? "QR compartido" : "Enviar QR"}
          </button>
        </div>
      </div>
    </div>
  );
}
