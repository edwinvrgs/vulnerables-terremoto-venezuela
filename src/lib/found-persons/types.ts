export type FoundPersonCandidate = {
  nombre_completo: string;
  informacion_relevante: string | null;
  fuente_url: string;
  raw?: Record<string, unknown>;
};

export type PublicFoundPerson = {
  nombre_completo: string;
  informacion_relevante: string | null;
  fuente_url: string;
};
