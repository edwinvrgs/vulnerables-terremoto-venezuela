"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, TileLayer } from "react-leaflet";
import type { CasoDetail } from "@/lib/dashboard";
import { prioridadVisual } from "@/lib/dashboard-logic";
import { CENTRO_VENEZUELA } from "@/lib/geocoding";

const colorByPriority: Record<string, string> = {
  critica: "#dc2626",
  urgente: "#ea580c",
  media: "#ca8a04",
  atendida: "#16a34a",
  cerrada: "#64748b",
};

export default function MapaDashboard({
  casos,
  seleccionadoId,
  onSelect,
}: {
  casos: CasoDetail[];
  seleccionadoId: string | null;
  onSelect: (id: string) => void;
}) {
  const conGps = casos.filter((c) => typeof c.lat === "number" && typeof c.lng === "number");

  return (
    <MapContainer
      center={[CENTRO_VENEZUELA.lat, CENTRO_VENEZUELA.lng]}
      zoom={6}
      scrollWheelZoom={true}
      className="z-0 h-[520px] w-full rounded-xl border border-slate-200"
    >
      <TileLayer
        attribution="&copy; colaboradores de OpenStreetMap"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {conGps.map((caso) => {
        const visual = prioridadVisual(caso);
        const color = colorByPriority[visual];
        return (
          <CircleMarker
            key={caso.id}
            center={[caso.lat!, caso.lng!]}
            radius={seleccionadoId === caso.id ? 16 : 11}
            eventHandlers={{ click: () => onSelect(caso.id) }}
            pathOptions={{ color, fillColor: color, fillOpacity: 0.7, weight: 3 }}
          />
        );
      })}
    </MapContainer>
  );
}
