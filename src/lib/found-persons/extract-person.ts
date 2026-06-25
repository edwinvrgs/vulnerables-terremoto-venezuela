const NAME_PATTERNS = [
  /(?:[Ee]ncontrad[oa]|[Ll]ocalizad[oa]|[Aa]pareci[oó]|[Uu]bicad[oa])\s+(?:a\s+)?([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/,
  /([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})\s+(?:fue\s+)?(?:[Ee]ncontrad[oa]|[Ll]ocalizad[oa]|[Uu]bicad[oa])/, 
];

const LOCATION_PATTERN = /(?:en|refugio|hospital|sector|municipio)\s+([A-ZÁÉÍÓÚÑ][\wáéíóúñÁÉÍÓÚÑ\s.-]{2,80})/i;

export function extractFoundPerson(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const nombre_detectado = NAME_PATTERNS.map((pattern) => normalized.match(pattern)?.[1])
    .find(Boolean)
    ?.trim() ?? null;

  const ubicacion_detectada = normalized.match(LOCATION_PATTERN)?.[1]?.trim() ?? null;

  let score_confianza = 15;
  if (nombre_detectado) score_confianza += 35;
  if (ubicacion_detectada) score_confianza += 15;
  if (/\b(encontrad[oa]|localizad[oa]|con vida|en refugio|hospitalizad[oa])\b/i.test(normalized)) {
    score_confianza += 25;
  }
  if (/\b(terremoto|sismo|venezuela|refugio)\b/i.test(normalized)) score_confianza += 10;

  return {
    nombre_detectado,
    ubicacion_detectada,
    score_confianza: Math.min(score_confianza, 100),
  };
}
