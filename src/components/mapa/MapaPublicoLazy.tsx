"use client";

import dynamic from "next/dynamic";
import type { MapaPunto } from "@/lib/stats";

// Leaflet touches `window`, so it must render client-side only.
const MapaPublico = dynamic(() => import("./MapaPublico"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-400">
      Cargando mapa…
    </div>
  ),
});

export default function MapaPublicoLazy({ puntos }: { puntos: MapaPunto[] }) {
  return <MapaPublico puntos={puntos} />;
}
