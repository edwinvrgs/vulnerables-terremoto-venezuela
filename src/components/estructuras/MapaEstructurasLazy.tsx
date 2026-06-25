"use client";

import dynamic from "next/dynamic";
import type { Estructura } from "@/lib/estructuras";

// Leaflet touches `window`, so it must render client-side only.
const MapaEstructuras = dynamic(() => import("./MapaEstructuras"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full animate-pulse items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-400 sm:h-[520px]">
      Cargando mapa…
    </div>
  ),
});

export default function MapaEstructurasLazy(props: {
  estructuras: Estructura[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  return <MapaEstructuras {...props} />;
}
