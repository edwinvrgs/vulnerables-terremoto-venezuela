import type { EstructuraForm } from "./schemas";

/**
 * Client-side domain helpers for the public structures feature.
 *
 * Reads/writes go through the /api/estructuras route handlers (which add
 * Turnstile verification on create and salted hashing of IP/phone on
 * vote/flag). The browser never sees a raw hash; the row shape below is the
 * public, PII-free projection returned by the API.
 */

export type Estructura = {
  id: string;
  categoria: string;
  titulo: string;
  descripcion: string | null;
  severidad: number; // 1 leve · 2 moderado · 3 grave
  estado_estructura: string | null;
  estado: string | null;
  municipio: string | null;
  zona: string | null;
  direccion: string | null;
  lat: number | null;
  lng: number | null;
  ubicacion_aproximada: boolean;
  fuente: string | null;
  up_votos: number;
  down_votos: number;
  nivel_confianza: string; // sin_verificar | confirmado | reportado
  foto_url: string | null;
  created_at: string;
  updated_at: string;
};

/** Visual scale for severity, reused by the map markers and the cards. */
export const SEVERIDAD_META: Record<number, { label: string; color: string }> = {
  1: { label: "Leve", color: "#64748b" }, // slate-500
  2: { label: "Moderado", color: "#ea580c" }, // urgente
  3: { label: "Grave", color: "#dc2626" }, // critica
};

export function severidadMeta(severidad: number) {
  return SEVERIDAD_META[severidad] ?? SEVERIDAD_META[2];
}

/* --------------------------- API calls ------------------------------------ */

export type FiltrosEstructura = {
  categoria?: string;
  severidadMin?: number;
};

export async function listarEstructuras(
  filtros: FiltrosEstructura = {},
): Promise<Estructura[]> {
  const params = new URLSearchParams();
  if (filtros.categoria) params.set("categoria", filtros.categoria);
  if (filtros.severidadMin) params.set("severidadMin", String(filtros.severidadMin));
  const qs = params.toString();
  const res = await fetch(`/api/estructuras${qs ? `?${qs}` : ""}`);
  if (!res.ok) throw new Error("No se pudieron cargar los reportes");
  const data = (await res.json()) as { estructuras: Estructura[] };
  return data.estructuras;
}

export async function reportarEstructura(
  form: EstructuraForm,
  turnstileToken?: string,
): Promise<{ id: string }> {
  const res = await fetch("/api/estructuras", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ form, turnstileToken: turnstileToken ?? "" }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "No se pudo enviar el reporte");
  }
  return (await res.json()) as { id: string };
}

export type ResultadoVoto = {
  up_votos: number;
  down_votos: number;
  nivel_confianza: string;
};

export async function votarEstructura(
  id: string,
  valor: 1 | -1,
): Promise<ResultadoVoto> {
  const res = await fetch(`/api/estructuras/${id}/voto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ valor }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "No se pudo registrar el voto");
  }
  return (await res.json()) as ResultadoVoto;
}

export async function reportarAbusoEstructura(
  id: string,
  payload: { telefono: string; motivo?: string; website?: string },
): Promise<void> {
  const res = await fetch(`/api/estructuras/${id}/reporte`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "No se pudo reportar");
  }
}

/* --------------------------- local vote memory ---------------------------- */
// Remember this device's vote per structure so the UI can highlight it. The
// server is the source of truth (one vote per hashed IP); this is just UX.

const VOTOS_KEY = "estructuras_votos_v1";

type VotoMap = Record<string, 1 | -1>;

function leerVotos(): VotoMap {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(VOTOS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function getVotoLocal(id: string): 1 | -1 | undefined {
  return leerVotos()[id];
}

export function setVotoLocal(id: string, valor: 1 | -1): void {
  if (typeof window === "undefined") return;
  const votos = leerVotos();
  votos[id] = valor;
  try {
    localStorage.setItem(VOTOS_KEY, JSON.stringify(votos));
  } catch {
    /* ignore quota errors */
  }
}

/* --------------------------- foto del reporte ----------------------------- */
// Comprime una imagen redibujándola en un canvas (máx 1600px, JPEG 0.8). El
// re-encode elimina los metadatos EXIF — incluido el GPS embebido, importante
// para privacidad. Sin dependencias. Devuelve un Blob listo para subir.
export const FOTO_MAX_BYTES = 8 * 1024 * 1024; // límite de entrada (antes de comprimir)
export const FOTO_TIPOS = ["image/jpeg", "image/png", "image/webp"];

export function comprimirImagen(file: File, maxLado = 1600, calidad = 0.8): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const escala = Math.min(1, maxLado / Math.max(img.width, img.height));
      const w = Math.round(img.width * escala);
      const h = Math.round(img.height * escala);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("No se pudo procesar la imagen"));
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo procesar la imagen"))),
        "image/jpeg",
        calidad,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Archivo de imagen inválido"));
    };
    img.src = url;
  });
}

// Sube la foto al bucket público `estructuras-fotos` con el cliente anon del
// navegador (RLS permite solo INSERT). Devuelve la URL pública.
export async function subirFotoEstructura(file: File): Promise<string> {
  if (!FOTO_TIPOS.includes(file.type)) {
    throw new Error("Formato no admitido. Usa JPG, PNG o WEBP.");
  }
  if (file.size > FOTO_MAX_BYTES) {
    throw new Error("La imagen es demasiado grande (máx. 8 MB).");
  }
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const blob = await comprimirImagen(file);
  // Nombre aleatorio sin datos del usuario; siempre .jpg tras comprimir.
  const nombre = `${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from("estructuras-fotos")
    .upload(nombre, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error("No se pudo subir la foto. Intenta de nuevo.");
  const { data } = supabase.storage.from("estructuras-fotos").getPublicUrl(nombre);
  return data.publicUrl;
}
