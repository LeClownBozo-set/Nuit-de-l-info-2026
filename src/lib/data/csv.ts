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

export function escapeCsv(value: string | number): string {
  const text = String(value);
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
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
