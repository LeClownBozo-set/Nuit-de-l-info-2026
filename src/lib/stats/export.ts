import { escapeCsv } from '../data/csv';
import { PRODUCTS, SYMPTOMS, WASTE_TYPES, type ExportFormat, type SessionFilter, type Spot, type SurfSession } from '../types';
import { anonymizeWaterman } from './anonymize';

/**
 * Export Surfrider en flux (GreenSkill) : un générateur produit le fichier morceau par morceau,
 * sans jamais construire la chaîne complète ni sérialiser le tableau entier d'un coup.
 * Colonnes alignées sur la fiche papier Surfrider : une colonne par produit, type de déchet et symptôme.
 * Le waterman est pseudonymisé (l'URL d'export est publique).
 */

/** Séparateur « ; » et BOM UTF-8 : le fichier s'ouvre directement dans un tableur français. */
export const CSV_SEPARATOR = ';';
export const CSV_BOM = '﻿';

const prefixed = (prefix: string, keys: readonly string[]) => keys.map((k) => `${prefix}_${k.replaceAll('-', '_')}`);

export const EXPORT_COLUMNS = [
  'id',
  'ville',
  'spot',
  'waterman',
  'pratique',
  'date',
  'heure_debut',
  'heure_fin',
  'duree',
  'duree_min',
  'baigneurs',
  'pratiquants_nautiques',
  'bateaux_peche',
  'bateaux_loisir',
  'bateaux_voile',
  ...prefixed('produit', PRODUCTS),
  ...prefixed('dechets', WASTE_TYPES),
  ...prefixed('symptome', SYMPTOMS),
  'notes',
  'source',
  'cree_le',
] as const;

/** Durée en minutes vers hh:mm, comme sur la fiche papier. */
export function minutesToHhmm(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export interface ExportRecord {
  id: string;
  city: string;
  spot: string;
  waterman: string;
  practice: SurfSession['practice'];
  date: string;
  startTime: string;
  endTime: string;
  duration: string;
  durationMin: number;
  crowd: SurfSession['crowd'];
  products: SurfSession['products'];
  waste: SurfSession['waste'];
  symptoms: SurfSession['symptoms'];
  notes: string;
  source: SurfSession['source'];
  createdAt: string;
}

export function toExportRecord(s: SurfSession, spots: Map<string, Spot>): ExportRecord {
  const spot = spots.get(s.spotId);
  return {
    id: s.id,
    city: spot?.city ?? '',
    spot: spot?.name ?? s.spotId,
    waterman: anonymizeWaterman(s.waterman),
    practice: s.practice,
    date: s.date,
    startTime: s.startTime,
    endTime: s.endTime,
    duration: minutesToHhmm(s.durationMin),
    durationMin: s.durationMin,
    crowd: s.crowd,
    products: s.products,
    waste: s.waste,
    symptoms: s.symptoms,
    notes: s.notes ?? '',
    source: s.source,
    createdAt: s.createdAt,
  };
}

export function recordToCsvRow(r: ExportRecord): string {
  const wasteCount = (type: string) => r.waste.filter((w) => w.type === type).reduce((sum, w) => sum + w.count, 0);
  const flag = (present: boolean) => (present ? 1 : 0);
  return [
    r.id,
    r.city,
    r.spot,
    r.waterman,
    r.practice,
    r.date,
    r.startTime,
    r.endTime,
    r.duration,
    r.durationMin,
    r.crowd.bathers,
    r.crowd.practitioners,
    r.crowd.fishingBoats,
    r.crowd.leisureBoats,
    r.crowd.sailBoats,
    ...PRODUCTS.map((p) => flag(r.products.includes(p))),
    ...WASTE_TYPES.map(wasteCount),
    ...SYMPTOMS.map((s) => flag(r.symptoms.includes(s))),
    r.notes,
    r.source,
    r.createdAt,
  ]
    .map(escapeCsv)
    .join(CSV_SEPARATOR);
}

export interface ExportMeta {
  generatedAt: string;
  filter: SessionFilter;
}

function* csvChunks(records: Iterable<ExportRecord>): Generator<string> {
  yield `${CSV_BOM}${EXPORT_COLUMNS.join(CSV_SEPARATOR)}\r\n`;
  for (const r of records) yield `${recordToCsvRow(r)}\r\n`;
}

function* jsonChunks(records: Iterable<ExportRecord>, meta: ExportMeta): Generator<string> {
  yield `{"source":"Line-up, fiches post-session pour Surfrider Foundation Europe","generatedAt":${JSON.stringify(meta.generatedAt)},"filter":${JSON.stringify(meta.filter)},"sessions":[`;
  let first = true;
  for (const r of records) {
    yield `${first ? '' : ','}\n${JSON.stringify(r)}`;
    first = false;
  }
  yield '\n]}\n';
}

function* records(sessions: Iterable<SurfSession>, spots: Spot[]): Generator<ExportRecord> {
  const byId = new Map(spots.map((s) => [s.id, s]));
  for (const s of sessions) yield toExportRecord(s, byId);
}

/** Morceaux successifs du fichier d'export. */
export function exportChunks(
  sessions: Iterable<SurfSession>,
  spots: Spot[],
  format: ExportFormat,
  meta: ExportMeta,
): Generator<string> {
  const rows = records(sessions, spots);
  return format === 'csv' ? csvChunks(rows) : jsonChunks(rows, meta);
}

export function parseExportFormat(value: string | null): ExportFormat | null {
  return value === 'csv' || value === 'json' ? value : null;
}

export function exportFileName(format: ExportFormat, now: Date): string {
  return `surfrider-sessions-${now.toISOString().slice(0, 10)}.${format}`;
}
