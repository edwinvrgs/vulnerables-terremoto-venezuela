"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { CasoDetail } from "@/lib/dashboard";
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

const COLOR_BORDES: Record<string, string> = {
  critica: "#b91c1c",
  urgente: "#c2410c",
  media: "#a16207",
  atendida: "#15803d",
  cerrada: "#475569",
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
  const sinGps = casos.filter((c) => c.lat == null || c.lng == null);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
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
          const borde = COLOR_BORDES[visual];
          return (
            <CircleMarker
              key={caso.id}
              center={[caso.lat!, caso.lng!]}
              radius={seleccionadoId === caso.id ? 16 : 11}
              eventHandlers={{ click: () => onSelect(caso.id) }}
              pathOptions={{ color: borde, fillColor: color, fillOpacity: 0.7, weight: 3 }}
            >
              <Popup>
                <div className="min-w-[180px] text-sm">
                  <p className="font-bold text-slate-900">{nombreCaso(caso)}</p>
                  <p className="text-xs text-slate-500">{caso.numero_caso}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      Prioridad {caso.prioridad}
                    </span>
                    {caso.atrapado_escombros && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                        Atrapado
                      </span>
                    )}
                    {caso.severidad_lesion === "grave" && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                        Herido grave
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    {[caso.sector, caso.parroquia, caso.municipio].filter(Boolean).join(", ") || "Ubicación sin detalle"}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Casos sin coordenadas</h2>
        <p className="mt-1 text-sm text-slate-600">
          {sinGps.length === 0
            ? "Todos los casos filtrados tienen coordenadas y aparecen en el mapa."
            : `${sinGps.length} caso${sinGps.length === 1 ? "" : "s"} no aparecen en el mapa por falta de coordenadas.`}
        </p>
        {sinGps.length > 0 && (
          <div className="mt-4 space-y-3">
            {sinGps.map((caso) => (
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
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
