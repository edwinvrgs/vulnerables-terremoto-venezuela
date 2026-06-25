import { NextRequest, NextResponse } from "next/server";

const NOMINATIM = "https://nominatim.openstreetmap.org";
const USER_AGENT =
  "VulnerablesTerremotoVenezuela/1.0 (jesusareyesv.ve@gmail.com)";

/**
 * Proxy for Nominatim (OpenStreetMap) geocoding requests.
 *
 * Nominatim's usage policy requires a descriptive User-Agent and prohibits
 * embedding their URL directly in client-side JS for any significant volume.
 * This route adds the required header and keeps the Nominatim URL server-side.
 *
 * Forward:  GET /api/geocode?q=<address>
 * Reverse:  GET /api/geocode?lat=<lat>&lon=<lon>
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = searchParams.get("q");
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  let nominatimUrl: string;

  if (q) {
    const params = new URLSearchParams({
      format: "jsonv2",
      limit: "1",
      countrycodes: "ve",
      q,
    });
    nominatimUrl = `${NOMINATIM}/search?${params}`;
  } else if (lat && lon) {
    const params = new URLSearchParams({ format: "jsonv2", lat, lon });
    nominatimUrl = `${NOMINATIM}/reverse?${params}`;
  } else {
    return NextResponse.json(
      { error: "Provide q= for forward or lat= & lon= for reverse geocoding" },
      { status: 400 },
    );
  }

  try {
    const res = await fetch(nominatimUrl, {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      // Nominatim asks for ≤1 req/sec; in practice Next.js caches identical
      // URLs server-side so repeated requests for the same address are free.
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Nominatim error" }, { status: res.status });
    }

    const data: unknown = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Geocoding unavailable" }, { status: 502 });
  }
}
