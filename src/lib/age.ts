/**
 * Age helpers. Age is derived from `fecha_nacimiento` rather than stored
 * (Postgres can't keep a STORED generated age column — AGE() isn't immutable).
 */

export function calcularEdad(fecha?: string | null): number | null {
  if (!fecha) return null;
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let edad = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) edad--;
  return edad;
}

export type GrupoEtario = "nino" | "adulto" | "anciano";

export function grupoEtario(fecha?: string | null): GrupoEtario | null {
  const edad = calcularEdad(fecha);
  if (edad === null) return null;
  if (edad < 18) return "nino";
  if (edad >= 65) return "anciano";
  return "adulto";
}
