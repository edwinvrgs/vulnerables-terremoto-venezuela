"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { CasoDashboard } from "@/lib/dashboard";
import { casoTieneAlertaGps, nombreCaso } from "@/lib/dashboard";
import { prioridadVisual } from "@/lib/dashboard-logic";
import { CENTRO_VENEZUELA } from "@/lib/geocoding";

const colorByPriority = {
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
  casos: CasoDashboard[];
  seleccionadoId: string | null;
  onSelect: (id: string) => void;
}) {
  const conGps = casos.filter((c) => typeof c.lat === "number" && typeof c.lng === "number");
  const sinGps = casos.filter((c) => c.lat == null || c.lng == null);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <MapContainer
        center={[CENTRO_VENEZUELA.lat, CENTRO_VENEZUELA.lng]}
        zoom={6}
        scrollWheelZoom={false}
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
              radius={seleccionadoId === caso.id ? 14 : 10}
              eventHandlers={{ click: () => onSelect(caso.id) }}
              pathOptions={{ color, fillColor: color, fillOpacity: 0.35, weight: 2 }}
            >
              <Popup>
                <strong>{nombreCaso(caso)}</strong>
                <br />
                {caso.numero_caso}
                <br />
                Prioridad {caso.prioridad}
                {caso.atrapado_escombros ? " · Atrapado" : ""}
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Casos sin coordenadas</h2>
        <p className="mt-1 text-sm text-slate-600">
          Estos casos no aparecen como pin. Deben revisarse desde triage.
        </p>
        <div className="mt-4 space-y-3">
          {sinGps.length === 0 ? (
            <p className="text-sm text-slate-500">Todos los casos filtrados tienen coordenadas.</p>
          ) : (
            sinGps.map((caso) => (
              <button
                key={caso.id}
                type="button"
                onClick={() => onSelect(caso.id)}
                className="block w-full rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50"
              >
                <span className="block text-sm font-bold text-slate-900">{nombreCaso(caso)}</span>
                <span className="block text-xs text-slate-500">{caso.numero_caso}</span>
                {casoTieneAlertaGps(caso) && (
                  <span className="mt-2 inline-block rounded-full bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">
                    Atrapado sin GPS
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
