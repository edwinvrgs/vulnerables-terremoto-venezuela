"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  ScaleControl,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";
import { CENTRO_VENEZUELA, getDevicePosition } from "@/lib/geocoding";
import {
  labelFor,
  CATEGORIA_ESTRUCTURA,
  ESTADO_ESTRUCTURA,
  NIVEL_CONFIANZA,
} from "@/lib/constants";
import { severidadMeta, type Estructura } from "@/lib/estructuras";
import {
  CATEGORY_GLYPH_PATH,
  CATEGORY_ICON,
  IconAlert,
  IconCheck,
  IconNavigation,
  IconPin,
  IconThumbsDown,
  IconThumbsUp,
} from "./icons";

const CONF_ICON: Record<string, (p: { size?: number }) => React.ReactElement> = {
  confirmado: IconCheck,
  reportado: IconAlert,
  sin_verificar: IconAlert,
};
const CONF_CLASS: Record<string, string> = {
  confirmado: "estpop-conf-ok",
  reportado: "estpop-conf-warn",
  sin_verificar: "estpop-conf-muted",
};

// Tarjeta del popup (contenido React; el contenedor de Leaflet se reestiliza en globals.css).
function PopupCard({ e }: { e: Estructura }) {
  const { color, label: sevLabel } = severidadMeta(e.severidad);
  const CatIcon = CATEGORY_ICON[e.categoria] ?? IconAlert;
  const ConfIcon = CONF_ICON[e.nivel_confianza] ?? IconAlert;
  const lugar = [e.zona, e.municipio, e.estado].filter(Boolean).join(", ");
  const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}`;
  return (
    <div className="estpop">
      <div className="estpop-body">
        <div className="estpop-cat">
          <span style={{ color }} className="estpop-cat-icon"><CatIcon size={14} /></span>
          <span className="estpop-cat-label">{labelFor(CATEGORIA_ESTRUCTURA, e.categoria)}</span>
          <span aria-hidden="true" className="estpop-cat-dot" style={{ backgroundColor: color }} />
          <span style={{ color }} className="estpop-sev">{sevLabel}</span>
        </div>
        <h3 className="estpop-title" style={{ color }}>{e.titulo}</h3>
        {e.estado_estructura && (
          <div className="estpop-sub">{labelFor(ESTADO_ESTRUCTURA, e.estado_estructura)}</div>
        )}
        {e.foto_url && (
          <a href={e.foto_url} target="_blank" rel="noopener noreferrer" className="estpop-foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.foto_url} alt={`Foto del reporte: ${e.titulo}`} loading="lazy" />
          </a>
        )}
        <div className="estpop-chips">
          <span className={`estpop-conf ${CONF_CLASS[e.nivel_confianza] ?? CONF_CLASS.sin_verificar}`}>
            <ConfIcon size={12} />
            {NIVEL_CONFIANZA[e.nivel_confianza] ?? e.nivel_confianza}
          </span>
          <span className="estpop-votes" aria-label={`${e.up_votos} a favor, ${e.down_votos} en contra`}>
            <IconThumbsUp size={13} /> {e.up_votos}
            <IconThumbsDown size={13} /> {e.down_votos}
          </span>
        </div>
        {lugar && (
          <div className="estpop-loc">
            <IconPin size={13} />
            <span>{lugar}{e.ubicacion_aproximada ? " (aprox.)" : ""}</span>
          </div>
        )}
        <a className="estpop-cta" href={dirUrl} target="_blank" rel="noopener noreferrer">
          <IconNavigation size={15} />
          Cómo llegar
        </a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ markers */
// Teardrop pin built as an asset-free divIcon (default Leaflet PNGs break under
// the bundler). Color = severity; a category glyph in white sits in the head so
// the pin reads at a glance without relying on color alone. Selected pins get a
// ring; severity-3 (grave) gets a soft pulse (disabled under reduced-motion via
// the .est-pin-pulse CSS rule).
const pinCache = new Map<string, L.DivIcon>();

function pinIcon(categoria: string, color: string, grave: boolean, selected: boolean): L.DivIcon {
  const key = `${categoria}-${color}-${grave}-${selected}`;
  const cached = pinCache.get(key);
  if (cached) return cached;

  const w = selected ? 38 : 32;
  const h = Math.round(w * 1.32);
  const glyph = CATEGORY_GLYPH_PATH[categoria] ?? CATEGORY_GLYPH_PATH.otro;
  // El círculo blanco de la cabeza está en cx=16 cy=16 de un viewBox 32×42:
  // su centro en píxeles es (w/2, (16/42)·h). Centramos el glifo ahí en ambos ejes.
  const g = Math.round(w * 0.46);
  const cx = w / 2;
  const cy = (16 / 42) * h;
  const left = cx - g / 2;
  const top = cy - g / 2;
  const ring = selected ? "box-shadow:0 0 0 4px rgba(37,99,235,.35);border-radius:50%;" : "";
  const pulse = grave ? `<span class="est-pin-pulse" style="--c:${color}"></span>` : "";
  const html = `
    <div class="est-pin${selected ? " est-pin-selected" : ""}" style="position:relative;width:${w}px;height:${h}px;filter:drop-shadow(0 3px 4px rgba(15,23,42,.35));">
      ${pulse}
      <svg width="${w}" height="${h}" viewBox="-1 -1 34 44" xmlns="http://www.w3.org/2000/svg" style="position:relative;display:block;">
        <path d="M16 0C7.2 0 0 7.2 0 16c0 11 14 24.5 15.1 25.6a1.3 1.3 0 0 0 1.8 0C18 40.5 32 27 32 16 32 7.2 24.8 0 16 0z" fill="${color}" stroke="#fff" stroke-width="1.5"/>
        <circle cx="16" cy="16" r="11.5" fill="#fff"/>
      </svg>
      <span style="position:absolute;top:${top}px;left:${left}px;width:${g}px;height:${g}px;display:flex;align-items:center;justify-content:center;${ring}">
        <svg width="${g}" height="${g}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;">${glyph}</svg>
      </span>
    </div>`;
  const icon = L.divIcon({
    className: "",
    html,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    popupAnchor: [0, -h + 8],
  });
  pinCache.set(key, icon);
  return icon;
}

/* ------------------------------------------------------- imperative helpers */
function FitToMarkers({ puntos }: { puntos: Estructura[] }) {
  const map = useMap();
  const key = puntos.map((p) => p.id).join(",");
  useEffect(() => {
    if (puntos.length === 0) return;
    if (puntos.length === 1) {
      map.setView([puntos[0].lat as number, puntos[0].lng as number], 13);
      return;
    }
    const bounds = L.latLngBounds(
      puntos.map((p) => [p.lat as number, p.lng as number] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

function LocateButton({
  onLocate,
}: {
  onLocate: (pos: { lat: number; lng: number; accuracy: number }) => void;
}) {
  const map = useMap();
  const [cargando, setCargando] = useState(false);
  async function locate() {
    setCargando(true);
    try {
      const p = await getDevicePosition();
      onLocate(p);
      map.flyTo([p.lat, p.lng], 14, { duration: 0.8 });
    } catch {
      /* el usuario verá el mapa sin recentrar */
    } finally {
      setCargando(false);
    }
  }
  return (
    <button
      type="button"
      onClick={locate}
      disabled={cargando}
      aria-label="Centrar en mi ubicación"
      title="Mi ubicación"
      className="est-map-btn"
    >
      {cargando ? (
        <span className="est-spin" aria-hidden="true" />
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12h3M19 12h3M12 2v3M12 19v3" />
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      )}
    </button>
  );
}

// Pan to the selected report (clic en una tarjeta o en otro marker) sin cambiar
// el zoom bruscamente, para mantener la continuidad espacial.
function PanToSelected({ punto }: { punto: Estructura | null }) {
  const map = useMap();
  useEffect(() => {
    if (!punto || punto.lat == null || punto.lng == null) return;
    map.panTo([punto.lat, punto.lng], { animate: true, duration: 0.5 });
  }, [punto, map]);
  return null;
}

// Leaflet renders blank when its container was display:none at mount (mobile
// Mapa/Lista toggle). Recompute size whenever the map becomes visible.
function InvalidateOnShow({ active }: { active: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (active) {
      const t = setTimeout(() => map.invalidateSize(), 60);
      return () => clearTimeout(t);
    }
  }, [active, map]);
  return null;
}

/* ----------------------------------------------------------------- the map */
export default function MapaEstructuras({
  estructuras,
  selectedId,
  onSelect,
  active = true,
}: {
  estructuras: Estructura[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  active?: boolean;
}) {
  const conPunto = useMemo(
    () =>
      estructuras.filter(
        (e) => typeof e.lat === "number" && typeof e.lng === "number",
      ),
    [estructuras],
  );
  const [userPos, setUserPos] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={[CENTRO_VENEZUELA.lat, CENTRO_VENEZUELA.lng]}
        zoom={6}
        scrollWheelZoom
        zoomControl={false}
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution="&copy; colaboradores de OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="bottomright" />
        <ScaleControl position="bottomleft" imperial={false} />
        <InvalidateOnShow active={active} />
        <FitToMarkers puntos={conPunto} />
        <PanToSelected punto={conPunto.find((p) => p.id === selectedId) ?? null} />

        {conPunto.map((e) => {
          const { color } = severidadMeta(e.severidad);
          const lat = e.lat as number;
          const lng = e.lng as number;
          return (
            <Marker
              key={e.id}
              position={[lat, lng]}
              icon={pinIcon(e.categoria, color, e.severidad >= 3, e.id === selectedId)}
              zIndexOffset={(e.id === selectedId ? 1000 : 0) + (e.severidad >= 3 ? 500 : 0)}
              eventHandlers={onSelect ? { click: () => onSelect(e.id) } : undefined}
            >
              <Popup maxWidth={280} minWidth={232} closeButton autoPan>
                <PopupCard e={e} />
              </Popup>
            </Marker>
          );
        })}

        {userPos && (
          <>
            <Circle
              center={[userPos.lat, userPos.lng]}
              radius={userPos.accuracy}
              pathOptions={{ color: "#2563eb", weight: 1, fillColor: "#2563eb", fillOpacity: 0.08 }}
            />
            <Marker
              position={[userPos.lat, userPos.lng]}
              interactive={false}
              icon={L.divIcon({
                className: "",
                html: '<span style="display:block;width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 4px rgba(37,99,235,.25),0 2px 5px rgba(15,23,42,.3)"></span>',
                iconSize: [16, 16],
                iconAnchor: [8, 8],
              })}
            />
          </>
        )}

        <div className="leaflet-top leaflet-right">
          <div className="leaflet-control est-map-controls">
            <LocateButton onLocate={setUserPos} />
          </div>
        </div>
      </MapContainer>

      <MapaLeyenda />
    </div>
  );
}

function MapaLeyenda() {
  const items = [
    { sev: 3, label: "Grave" },
    { sev: 2, label: "Moderado" },
    { sev: 1, label: "Leve" },
  ];
  return (
    <div className="est-legend" role="img" aria-label="Leyenda: color por gravedad del daño">
      <span className="est-legend-title">Gravedad</span>
      {items.map((i) => (
        <span key={i.sev} className="est-legend-row">
          <span className="est-legend-dot" style={{ backgroundColor: severidadMeta(i.sev).color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
