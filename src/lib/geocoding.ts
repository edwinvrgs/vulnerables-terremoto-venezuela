/**
 * Geolocation utilities. Geocoding calls our own /api/geocode proxy, which
 * adds the required User-Agent header and keeps the Nominatim URL server-side
 * (per their usage policy). Keep request volume low and debounced (~1 req/sec).
 */

const GEOCODE_PROXY = "/api/geocode";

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

  const url = `${GEOCODE_PROXY}?q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { signal });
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
  const url = `${GEOCODE_PROXY}?lat=${lat}&lon=${lng}`;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}

export type NominatimPartes = {
  displayName: string;
  /** Raw value of address.state from Nominatim — may need normalization to match ESTADOS. */
  state?: string;
  /** address.municipality ?? address.county ?? address.city ?? address.town */
  municipio?: string;
  /** Constructed from road + suburb/neighbourhood — suitable for the dirección field. */
  calleRef?: string;
};

/** Reverse geocode coordinates and return structured address components. */
export async function reverseGeocodePartes(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<NominatimPartes | null> {
  const url = `${GEOCODE_PROXY}?lat=${lat}&lon=${lng}`;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        state?: string;
        municipality?: string;
        county?: string;
        city?: string;
        town?: string;
        suburb?: string;
        neighbourhood?: string;
        road?: string;
      };
    };
    const addr = data.address ?? {};
    const callePartes = [addr.road, addr.suburb, addr.neighbourhood].filter(Boolean);
    return {
      displayName: data.display_name ?? "",
      state: addr.state,
      municipio: addr.municipality ?? addr.county ?? addr.city ?? addr.town,
      calleRef: callePartes.length > 0 ? callePartes.join(", ") : undefined,
    };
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
