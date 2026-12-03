import { PRACTICES, type Practice, type SessionFilter } from '../types';

/**
 * Filtres du tableau de bord et de l'export, lus depuis l'URL (?city=…&spotId=…&practice=…&from=…&to=…).
 * Une valeur invalide est ignorée plutôt que de casser la page.
 */

export type SearchParamsInput = URLSearchParams | Record<string, string | string[] | undefined>;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT = 80;

function read(params: SearchParamsInput, key: string): string | undefined {
  const raw = params instanceof URLSearchParams ? params.get(key) : params[key];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value ? value.slice(0, MAX_TEXT) : undefined;
}

function isPractice(value: string | undefined): value is Practice {
  return PRACTICES.some((p) => p === value);
}

function validDay(value: string | undefined): string | undefined {
  return value && DAY.test(value) && !Number.isNaN(Date.parse(value)) ? value : undefined;
}

export function parseSessionFilter(params: SearchParamsInput): SessionFilter {
  const practice = read(params, 'practice');
  const entries: [keyof SessionFilter, string | undefined][] = [
    ['city', read(params, 'city')],
    ['spotId', read(params, 'spotId')],
    ['practice', isPractice(practice) ? practice : undefined],
    ['from', validDay(read(params, 'from'))],
    ['to', validDay(read(params, 'to'))],
  ];
  return Object.fromEntries(entries.filter(([, v]) => v !== undefined));
}

/** Chaîne de requête pour l'export, qui reprend exactement les filtres affichés. */
export function filterToQuery(filter: SessionFilter): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filter)) if (value) params.set(key, value);
  return params.toString();
}
