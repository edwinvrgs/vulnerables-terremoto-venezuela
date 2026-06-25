"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { MapaPunto } from "@/lib/stats";
import { CENTRO_VENEZUELA } from "@/lib/geocoding";

export default function MapaPublico({ puntos }: { puntos: MapaPunto[] }) {
  return (
    <MapContainer
      center={[CENTRO_VENEZUELA.lat, CENTRO_VENEZUELA.lng]}
      zoom={6}
      scrollWheelZoom={false}
      className="z-0 h-[420px] w-full rounded-xl border border-slate-200"
    >
      <TileLayer
        attribution="&copy; colaboradores de OpenStreetMap"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {puntos.map((p, i) => {
        const critico = p.criticos > 0;
        const color = critico ? "#dc2626" : "#0d9488";
        const radius = Math.min(8 + p.total * 1.5, 28);
        const lugar = [p.sector, p.parroquia, p.municipio, p.estado]
          .filter(Boolean)
          .join(", ");
        return (
          <CircleMarker
            key={i}
            center={[p.lat, p.lng]}
            radius={radius}
            pathOptions={{ color, fillColor: color, fillOpacity: 0.35, weight: 2 }}
          >
            <Popup>
              <strong>{lugar || "Ubicación aproximada"}</strong>
              <br />
              {p.total} reporte{p.total === 1 ? "" : "s"}
              {critico
                ? ` · ${p.criticos} crítico${p.criticos === 1 ? "" : "s"}`
                : ""}
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
