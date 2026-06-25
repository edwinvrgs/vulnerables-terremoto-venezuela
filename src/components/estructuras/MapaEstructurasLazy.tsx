"use client";

import dynamic from "next/dynamic";
import type { Estructura } from "@/lib/estructuras";

// Leaflet touches `window`, so it must render client-side only.
const MapaEstructuras = dynamic(() => import("./MapaEstructuras"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[460px] w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-400">
      Cargando mapa…
    </div>
  ),
});

export default function MapaEstructurasLazy(props: {
  estructuras: Estructura[];
  onSelect?: (id: string) => void;
}) {
  return <MapaEstructuras {...props} />;
}
