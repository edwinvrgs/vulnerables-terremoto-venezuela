export const FOUND_PERSON_BASE_TERMS = [
  '"terremoto Venezuela" "encontrado"',
  '"terremoto Venezuela" "encontrada"',
  '"terremoto Venezuela" "apareció"',
  '"terremoto Venezuela" "localizado"',
  '"terremoto Venezuela" "localizada"',
  '"terremoto Venezuela" "está con vida"',
  '"terremoto Venezuela" "en refugio"',
];

const SOCIAL_SITES = ["x.com", "instagram.com", "facebook.com", "tiktok.com"];

export function buildFoundPersonSocialQueries(limit = 12) {
  return FOUND_PERSON_BASE_TERMS.slice(0, limit);
}

export function buildFoundPersonWebQueries(limit = 12) {
  return FOUND_PERSON_BASE_TERMS.slice(0, limit);
}

export function buildFoundPersonQueries(limit = 12) {
  const socialQueries = SOCIAL_SITES.flatMap((site) =>
    FOUND_PERSON_BASE_TERMS.slice(0, 3).map((term) => `site:${site} ${term}`),
  );

  return [...FOUND_PERSON_BASE_TERMS, ...socialQueries].slice(0, limit);
}
