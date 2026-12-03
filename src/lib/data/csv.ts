import type { SurfSession } from '../types';

/** Colonnes alignées sur la fiche papier Surfrider. */
export const CSV_HEADER = [
  'id',
  'spot',
  'waterman',
  'pratique',
  'date',
  'heure_debut',
  'heure_fin',
  'duree_min',
  'baigneurs',
  'pratiquants',
  'bateaux_peche',
  'bateaux_loisir',
  'bateaux_voile',
  'produits',
  'dechets',
  'symptomes',
  'source',
] as const;

/** Début de cellule qu'un tableur interprète comme une formule (injection CSV). */
const FORMULA_START = /^[=+\-@\t\r]/;

export function escapeCsv(value: string | number): string {
  const raw = String(value);
  const text = typeof value === 'string' && FORMULA_START.test(raw) ? `'${raw}` : raw;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function sessionToCsvRow(s: SurfSession): string {
  return [
    s.id,
    s.spotId,
    s.waterman,
    s.practice,
    s.date,
    s.startTime,
    s.endTime,
    s.durationMin,
    s.crowd.bathers,
    s.crowd.practitioners,
    s.crowd.fishingBoats,
    s.crowd.leisureBoats,
    s.crowd.sailBoats,
    s.products.join('|'),
    s.waste.map((w) => `${w.type}:${w.count}`).join('|'),
    s.symptoms.join('|'),
    s.source,
  ]
    .map(escapeCsv)
    .join(',');
}

export function toCsvRows(sessions: SurfSession[]): string[] {
  return [CSV_HEADER.join(','), ...sessions.map(sessionToCsvRow)];
}
