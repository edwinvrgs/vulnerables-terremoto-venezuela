"use client";

import dynamic from "next/dynamic";
import type { Estructura } from "@/lib/estructuras";

// Leaflet touches `window`, so it must render client-side only.
const MapaEstructuras = dynamic(() => import("./MapaEstructuras"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full animate-pulse items-center justify-center bg-slate-100 text-sm text-slate-400">
      Cargando mapa…
    </div>
  ),
});

export default function MapaEstructurasLazy(props: {
  estructuras: Estructura[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  active?: boolean;
}) {
  return <MapaEstructuras {...props} />;
}
