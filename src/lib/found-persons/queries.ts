export const FOUND_PERSON_BASE_TERMS = [
  '"terremoto Venezuela" "encontrado"',
  '"terremoto Venezuela" "encontrada"',
  '"terremoto Venezuela" "apareció"',
  '"terremoto Venezuela" "localizado"',
  '"terremoto Venezuela" "localizada"',
  '"terremoto Venezuela" "está con vida"',
  '"terremoto Venezuela" "en refugio"',
];

export function buildFoundPersonSocialQueries(limit = 0) {
  return FOUND_PERSON_BASE_TERMS.slice(0, Math.max(0, limit));
}

export function buildFoundPersonWebQueries(limit = 0) {
  return FOUND_PERSON_BASE_TERMS.slice(0, Math.max(0, limit));
}
