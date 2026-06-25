"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Marker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { CENTRO_VENEZUELA } from "@/lib/geocoding";
import { labelFor, CATEGORIA_ESTRUCTURA, NIVEL_CONFIANZA } from "@/lib/constants";
import { severidadMeta, type Estructura } from "@/lib/estructuras";

// Teardrop pin built as an asset-free divIcon (the default Leaflet marker PNGs
// break under the bundler). Color = severity; a white core keeps it readable on
// any tile. Severity 3 gets a slightly larger pin so the worst stands out.
const pinCache = new Map<string, L.DivIcon>();

function pinIcon(color: string, grande: boolean): L.DivIcon {
  const key = `${color}-${grande}`;
  const cached = pinCache.get(key);
  if (cached) return cached;

  const w = grande ? 30 : 26;
  const h = Math.round(w * 1.34);
  const html = `
    <div style="filter:drop-shadow(0 3px 3px rgba(15,23,42,.35));">
      <svg width="${w}" height="${h}" viewBox="0 0 26 35" xmlns="http://www.w3.org/2000/svg">
        <path d="M13 0C5.8 0 0 5.8 0 13c0 9 11 21 12.1 22.2a1.2 1.2 0 0 0 1.8 0C15 34 26 22 26 13 26 5.8 20.2 0 13 0z" fill="${color}"/>
        <circle cx="13" cy="13" r="5" fill="#fff"/>
      </svg>
    </div>`;
  const icon = L.divIcon({
    className: "",
    html,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    popupAnchor: [0, -h + 6],
  });
  pinCache.set(key, icon);
  return icon;
}

export default function MapaEstructuras({
  estructuras,
  onSelect,
}: {
  estructuras: Estructura[];
  onSelect?: (id: string) => void;
}) {
  const conPunto = estructuras.filter(
    (e) => typeof e.lat === "number" && typeof e.lng === "number",
  );

  return (
    <MapContainer
      center={[CENTRO_VENEZUELA.lat, CENTRO_VENEZUELA.lng]}
      zoom={6}
      scrollWheelZoom={false}
      className="z-0 h-[460px] w-full rounded-xl border border-slate-200"
    >
      <TileLayer
        attribution="&copy; colaboradores de OpenStreetMap"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {conPunto.map((e) => {
        const { color } = severidadMeta(e.severidad);
        const lugar = [e.zona, e.municipio, e.estado].filter(Boolean).join(", ");
        return (
          <Marker
            key={e.id}
            position={[e.lat as number, e.lng as number]}
            icon={pinIcon(color, e.severidad >= 3)}
            zIndexOffset={e.severidad >= 3 ? 500 : 0}
            eventHandlers={onSelect ? { click: () => onSelect(e.id) } : undefined}
          >
            <Popup>
              <strong>{e.titulo}</strong>
              <br />
              {labelFor(CATEGORIA_ESTRUCTURA, e.categoria)}
              {e.estado_estructura ? ` · ${e.estado_estructura}` : ""}
              <br />
              <span style={{ color: "#64748b" }}>
                {NIVEL_CONFIANZA[e.nivel_confianza] ?? e.nivel_confianza} · 👍{" "}
                {e.up_votos} 👎 {e.down_votos}
              </span>
              {lugar ? (
                <>
                  <br />
                  <span style={{ color: "#64748b" }}>{lugar}</span>
                </>
              ) : null}
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
