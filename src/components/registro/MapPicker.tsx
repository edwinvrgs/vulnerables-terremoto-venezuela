"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { CENTRO_VENEZUELA } from "@/lib/geocoding";

// Asset-free marker (the default Leaflet PNG icons break under bundlers).
const dotIcon = L.divIcon({
  className: "",
  html: '<div style="width:18px;height:18px;border-radius:9999px;background:#0d9488;border:3px solid white;box-shadow:0 0 0 1px #0d9488"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function ClickToSet({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Recenter({ lat, lng }: { lat?: number; lng?: number }) {
  const map = useMap();
  useEffect(() => {
    if (typeof lat === "number" && typeof lng === "number") {
      map.setView([lat, lng], Math.max(map.getZoom(), 14));
    }
  }, [lat, lng, map]);
  return null;
}

export default function MapPicker({
  lat,
  lng,
  onPick,
}: {
  lat?: number;
  lng?: number;
  onPick: (lat: number, lng: number) => void;
}) {
  const hasPos = typeof lat === "number" && typeof lng === "number";
  return (
    <MapContainer
      center={hasPos ? [lat!, lng!] : [CENTRO_VENEZUELA.lat, CENTRO_VENEZUELA.lng]}
      zoom={hasPos ? 14 : 6}
      className="z-0 h-72 w-full rounded-lg border border-slate-300"
    >
      <TileLayer
        attribution="&copy; colaboradores de OpenStreetMap"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickToSet onPick={onPick} />
      <Recenter lat={lat} lng={lng} />
      {hasPos && <Marker position={[lat!, lng!]} icon={dotIcon} />}
    </MapContainer>
  );
}
