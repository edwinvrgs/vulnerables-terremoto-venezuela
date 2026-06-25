const NAME_PATTERNS = [
  /(?:encontrad[oa]|localizad[oa]|rescatad[oa]|hallad[oa])\s+(?:a\s+)?([A-ZÁÉÍÓÚÑ][\p{L}'’-]+(?:\s+[A-ZÁÉÍÓÚÑ][\p{L}'’-]+){1,4}?)(?=\s+(?:en|con|por|tras|después|luego|,|\.)|[.,;:]|$)/iu,
  /(?:nombre|persona)\s*[:\-]\s*([A-ZÁÉÍÓÚÑ][\p{L}'’-]+(?:\s+[A-ZÁÉÍÓÚÑ][\p{L}'’-]+){1,4}?)(?=\s+(?:en|con|por|tras|después|luego|,|\.)|[.,;:]|$)/iu,
];

export function extractFoundPerson(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const nombre_completo = NAME_PATTERNS.map((pattern) => normalized.match(pattern)?.[1])
    .find(Boolean)
    ?.replace(/[.,;:]+$/, "")
    .trim() ?? null;

  return { nombre_completo };
}
