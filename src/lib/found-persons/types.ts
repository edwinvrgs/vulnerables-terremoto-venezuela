export const FOUND_PERSON_PLATFORMS = [
  "google",
  "x",
  "instagram",
  "facebook",
  "tiktok",
  "web",
  "github_ocr",
  "manual",
] as const;

export const FOUND_PERSON_STATUSES = [
  "por_verificar",
  "encontrada",
  "con_vida",
  "en_refugio",
  "hospitalizada",
  "fallecida_confirmada",
] as const;

export const VERIFICATION_STATUSES = [
  "pendiente",
  "confirmada",
  "descartada",
  "duplicada",
] as const;

export const CONFIDENCE_LEVELS = ["baja", "media", "alta"] as const;

export type FoundPersonPlatform = (typeof FOUND_PERSON_PLATFORMS)[number];
export type FoundPersonStatus = (typeof FOUND_PERSON_STATUSES)[number];
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

export type FoundPersonCandidate = {
  id: string;
  plataforma: FoundPersonPlatform;
  url: string;
  titulo: string | null;
  texto: string | null;
  nombre_detectado: string | null;
  ubicacion_detectada: string | null;
  score_confianza: number;
  estado_revision: VerificationStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_decision_reason?: string | null;
  expires_at?: string | null;
  created_at: string;
};

export type FoundPerson = {
  id: string;
  nombre: string | null;
  apellido: string | null;
  nombre_completo: string;
  edad_aproximada: number | null;
  estado: string | null;
  municipio: string | null;
  ubicacion_texto: string | null;
  estado_hallazgo: FoundPersonStatus;
  confianza: ConfidenceLevel;
  estado_verificacion: VerificationStatus;
  notas_internas: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_decision_reason?: string | null;
  created_at: string;
  updated_at: string;
};
