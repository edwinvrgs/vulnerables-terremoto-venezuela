"use client";

import { useState } from "react";
import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { MapaPunto } from "@/lib/stats";
import { CENTRO_VENEZUELA } from "@/lib/geocoding";

type Filtro = "todos" | "atrapados" | "no_atrapados";

const FILTRO_LABELS: Record<Filtro, string> = {
  todos: "Todos",
  atrapados: "Atrapados",
  no_atrapados: "Sin atrapados",
};

export default function MapaPublico({ puntos }: { puntos: MapaPunto[] }) {
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const puntosFiltrados = puntos.filter((p) =>
    filtro === "todos"
      ? true
      : filtro === "atrapados"
      ? p.atrapados > 0
      : p.atrapados === 0,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(["todos", "atrapados", "no_atrapados"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFiltro(f)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filtro === f
                ? f === "atrapados"
                  ? "bg-red-600 text-white"
                  : "bg-slate-800 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {FILTRO_LABELS[f]}
          </button>
        ))}
      </div>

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
        {puntosFiltrados.map((p, i) => {
          const atrapado = p.atrapados > 0;
          const critico = p.criticos > 0;
          const color = atrapado ? "#dc2626" : critico ? "#ea580c" : "#0d9488";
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
                {atrapado ? (
                  <>
                    {" · "}
                    <span style={{ color: "#dc2626", fontWeight: 700 }}>
                      {p.atrapados} atrapado{p.atrapados === 1 ? "" : "s"}
                    </span>
                  </>
                ) : critico ? (
                  ` · ${p.criticos} crítico${p.criticos === 1 ? "" : "s"}`
                ) : null}
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {filtro === "atrapados" && puntosFiltrados.length === 0 && (
        <p className="text-center text-sm text-slate-500">
          No hay reportes con personas atrapadas aún.
        </p>
      )}
    </div>
  );
}
