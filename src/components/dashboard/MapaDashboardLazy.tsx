"use client";

import dynamic from "next/dynamic";
import type { CasoDetail } from "@/lib/dashboard";

const MapaDashboard = dynamic(() => import("./MapaDashboard"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
      Cargando mapa...
    </div>
  ),
});

export default function MapaDashboardLazy({
  casos,
  seleccionadoId,
  onSelect,
}: {
  casos: CasoDetail[];
  seleccionadoId: string | null;
  onSelect: (id: string) => void;
}) {
  return <MapaDashboard casos={casos} seleccionadoId={seleccionadoId} onSelect={onSelect} />;
}
