/**
 * Geolocation utilities. Geocoding uses Nominatim (OpenStreetMap) — free, no
 * API key, and it sends permissive CORS headers so it works from the browser.
 * Keep request volume low and debounced (Nominatim usage policy: ~1 req/sec).
 */

const NOMINATIM = "https://nominatim.openstreetmap.org";

export type GeoResult = { lat: number; lng: number; displayName: string };

export type DireccionPartes = {
  estado?: string;
  municipio?: string;
  parroquia?: string;
  sector?: string;
  direccion?: string;
};

/** Build a single query string from the most specific part to the least. */
function construirConsulta(p: DireccionPartes): string {
  return [p.direccion, p.sector, p.parroquia, p.municipio, p.estado, "Venezuela"]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(", ");
}

/** Forward geocode an assembled address to approximate coordinates. */
export async function geocodeDireccion(
  partes: DireccionPartes,
  signal?: AbortSignal,
): Promise<GeoResult | null> {
  const q = construirConsulta(partes);
  if (q.replace(/Venezuela/i, "").replace(/[\s,]/g, "") === "") return null;

  const url = `${NOMINATIM}/search?format=jsonv2&limit=1&countrycodes=ve&q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" }, signal });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
    if (!Array.isArray(data) || data.length === 0) return null;
    return {
      lat: Number.parseFloat(data[0].lat),
      lng: Number.parseFloat(data[0].lon),
      displayName: data[0].display_name,
    };
  } catch {
    return null;
  }
}

/** Reverse geocode coordinates (e.g. after dropping a manual pin) to a label. */
export async function reverseGeocode(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<string | null> {
  const url = `${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" }, signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}

export type DevicePosition = { lat: number; lng: number; accuracy: number };

/** Request the device's GPS position. Resolves with accuracy in meters. */
export function getDevicePosition(): Promise<DevicePosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new Error("La geolocalización no está disponible en este dispositivo"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

/** Venezuela's geographic center — a sensible default map view. */
export const CENTRO_VENEZUELA = { lat: 8.0, lng: -66.0 } as const;
