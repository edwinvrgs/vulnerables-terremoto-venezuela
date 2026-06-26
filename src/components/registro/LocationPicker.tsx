"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { geocodeDireccion, getDevicePosition, reverseGeocodePartes } from "@/lib/geocoding";
import { ESTADOS, municipiosDe } from "@/data/venezuela";
import type { OrigenUbicacion } from "@/lib/constants";

const MapPicker = dynamic(() => import("./MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-sm text-slate-400">
      Cargando mapa…
    </div>
  ),
});

const ORIGEN_LABEL: Record<OrigenUbicacion, string> = {
  gps: "GPS del dispositivo",
  geocodificada: "a partir de la dirección",
  manual: "marcada en el mapa",
};

export function LocationPicker() {
  const { control, setValue, getValues } = useFormContext();

  function normalizarTexto(s: string) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  }

  function matchEstado(nominatimState: string): string | undefined {
    const norm = normalizarTexto(nominatimState);
    return ESTADOS.find((e) => normalizarTexto(e) === norm);
  }

  function matchMunicipio(estado: string, nominatimMunicipio: string): string | undefined {
    const norm = normalizarTexto(nominatimMunicipio);
    return municipiosDe(estado).find((m) => normalizarTexto(m) === norm);
  }
  const lat = useWatch({ control, name: "ubicacion.lat" }) as number | undefined;
  const lng = useWatch({ control, name: "ubicacion.lng" }) as number | undefined;
  const precision = useWatch({ control, name: "ubicacion.precision_gps" }) as
    | number
    | undefined;
  const origen = useWatch({ control, name: "ubicacion.origen_ubicacion" }) as
    | OrigenUbicacion
    | undefined;

  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cargando, setCargando] = useState<"gps" | "geo" | null>(null);

  function setPos(
    la: number,
    ln: number,
    opts: { precision?: number; origen: OrigenUbicacion },
  ) {
    setValue("ubicacion.lat", la, { shouldDirty: true });
    setValue("ubicacion.lng", ln, { shouldDirty: true });
    setValue("ubicacion.precision_gps", opts.precision, { shouldDirty: true });
    setValue("ubicacion.origen_ubicacion", opts.origen, { shouldDirty: true });
  }

  async function usarGps() {
    setCargando("gps");
    setMensaje(null);
    try {
      const p = await getDevicePosition();
      setPos(p.lat, p.lng, { precision: Math.round(p.accuracy), origen: "gps" });
      const partes = await reverseGeocodePartes(p.lat, p.lng);
      if (partes) {
        if (partes.state) {
          const estado = matchEstado(partes.state);
          if (estado) {
            setValue("ubicacion.estado", estado, { shouldDirty: true });
            if (partes.municipio) {
              const municipio = matchMunicipio(estado, partes.municipio);
              if (municipio) {
                setValue("ubicacion.municipio", municipio, { shouldDirty: true });
              }
            }
          }
        }
        if (!getValues("ubicacion.direccion")?.trim()) {
          const dir = partes.calleRef ?? partes.displayName;
          if (dir) setValue("ubicacion.direccion", dir, { shouldDirty: true });
        }
      }
    } catch {
      setMensaje(
        "No se pudo obtener tu ubicación. Activa el GPS o marca el punto en el mapa.",
      );
    } finally {
      setCargando(null);
    }
  }

  async function buscarDireccion() {
    setCargando("geo");
    setMensaje(null);
    const v = getValues("ubicacion");
    const r = await geocodeDireccion({
      estado: v.estado,
      municipio: v.municipio,
      parroquia: v.parroquia,
      sector: v.sector,
      direccion: v.direccion,
    });
    if (r) {
      setPos(r.lat, r.lng, { origen: "geocodificada" });
    } else {
      setMensaje(
        "No encontramos esa dirección. Marca el punto manualmente en el mapa.",
      );
    }
    setCargando(null);
  }

  const hasPos = typeof lat === "number" && typeof lng === "number";
  const accuracyWarn = origen === "gps" && precision != null && precision > 100;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={usarGps}
          disabled={cargando !== null}
          className="min-h-11 flex-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {cargando === "gps" ? "Obteniendo…" : "📍 Usar mi ubicación (GPS)"}
        </button>
        <button
          type="button"
          onClick={buscarDireccion}
          disabled={cargando !== null}
          className="min-h-11 flex-1 rounded-lg border border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
        >
          {cargando === "geo" ? "Buscando…" : "Buscar por dirección"}
        </button>
      </div>

      {mensaje && <p className="text-sm font-medium text-urgente">{mensaje}</p>}

      <MapPicker
        lat={lat}
        lng={lng}
        onPick={(la, ln) => setPos(la, ln, { origen: "manual" })}
      />
      <p className="text-xs text-slate-500">
        Toca el mapa para ajustar el punto exacto.
      </p>

      {hasPos && (
        <p className="text-sm text-slate-700">
          Ubicación: {lat!.toFixed(5)}, {lng!.toFixed(5)}
          {origen ? ` · ${ORIGEN_LABEL[origen]}` : ""}
          {precision != null ? ` · precisión ~${precision} m` : ""}
        </p>
      )}

      {accuracyWarn && (
        <p className="text-sm font-medium text-urgente">
          La precisión del GPS es baja (más de 100 m). Si puedes, ajusta el punto
          manualmente en el mapa.
        </p>
      )}
    </div>
  );
}
