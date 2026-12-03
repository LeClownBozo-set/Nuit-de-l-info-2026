import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import { anonymizeWaterman } from './anonymize';
import {
  CSV_BOM,
  EXPORT_COLUMNS,
  exportChunks,
  exportFileName,
  minutesToHhmm,
  parseExportFormat,
  recordToCsvRow,
  toExportRecord,
} from './export';
import { cleanSession, NOW } from './fixtures';

const meta = { generatedAt: NOW.toISOString(), filter: { city: 'Hossegor' } };
const session = cleanSession({
  id: 's-1',
  waterman: 'Maïa',
  durationMin: 90,
  crowd: { bathers: 4, practitioners: 9, fishingBoats: 1, leisureBoats: 2, sailBoats: 0 },
  products: ['creme-solaire', 'essence'],
  waste: [
    { type: 'plastique', count: 3 },
    { type: 'plastique', count: 1 },
    { type: 'megots', count: 2 },
  ],
  symptoms: ['otite'],
  notes: 'Eau trouble; odeur "bizarre"',
});

describe('minutesToHhmm', () => {
  it('formate une durée comme sur la fiche papier', () => {
    expect(minutesToHhmm(90)).toBe('01:30');
    expect(minutesToHhmm(5)).toBe('00:05');
    expect(minutesToHhmm(-10)).toBe('00:00');
  });
});

describe('lignes CSV', () => {
  const spots = new Map(MOCK_SPOTS.map((s) => [s.id, s]));
  const record = toExportRecord(session, spots);

  it('ajoute ville et nom du spot, pseudonymise le waterman', () => {
    expect(record).toMatchObject({ city: 'Hossegor', spot: 'La Gravière', duration: '01:30' });
    expect(record.waterman).toBe(anonymizeWaterman('Maïa'));
  });

  it('garde un spot inconnu tel quel', () => {
    expect(toExportRecord({ ...session, spotId: 'mystere', notes: undefined }, spots)).toMatchObject({ city: '', spot: 'mystere', notes: '' });
  });

  it('aligne chaque valeur sur sa colonne : produits 0/1, déchets comptés, symptômes 0/1', () => {
    const cells = recordToCsvRow(record).split(';');
    const at = (col: (typeof EXPORT_COLUMNS)[number]) => cells[EXPORT_COLUMNS.indexOf(col)];
    expect(at('ville')).toBe('Hossegor');
    expect(at('produit_creme_solaire')).toBe('1');
    expect(at('produit_maquillage')).toBe('0');
    expect(at('dechets_plastique')).toBe('4');
    expect(at('dechets_megots')).toBe('2');
    expect(at('symptome_otite')).toBe('1');
    expect(at('bateaux_loisir')).toBe('2');
  });

  it('échappe les notes qui contiennent séparateur et guillemets', () => {
    expect(recordToCsvRow(record)).toContain('"Eau trouble; odeur ""bizarre"""');
  });
});

describe('exportChunks', () => {
  it('produit un CSV en flux : BOM + en-tête puis une ligne par fiche', () => {
    const chunks = [...exportChunks([session, { ...session, id: 's-2' }], MOCK_SPOTS, 'csv', meta)];
    expect(chunks).toHaveLength(3);
    expect(chunks[0].startsWith(`${CSV_BOM}id;ville;spot;waterman`)).toBe(true);
    expect(chunks[2].startsWith('s-2;')).toBe(true);
    expect(chunks[0].split(';')).toHaveLength(EXPORT_COLUMNS.length);
  });

  it('produit un JSON valide en flux, sans nom de waterman', () => {
    const chunks = [...exportChunks([session, { ...session, id: 's-2' }], MOCK_SPOTS, 'json', meta)];
    expect(chunks.length).toBe(4);
    const parsed = JSON.parse(chunks.join(''));
    expect(parsed.filter).toEqual({ city: 'Hossegor' });
    expect(parsed.sessions.map((s: { id: string }) => s.id)).toEqual(['s-1', 's-2']);
    expect(chunks.join('')).not.toContain('Maïa');
  });

  it('produit un JSON valide sans fiche', () => {
    expect(JSON.parse([...exportChunks([], MOCK_SPOTS, 'json', meta)].join('')).sessions).toEqual([]);
  });
});

describe('format et nom de fichier', () => {
  it('accepte csv ou json uniquement', () => {
    expect(parseExportFormat('csv')).toBe('csv');
    expect(parseExportFormat('json')).toBe('json');
    expect(parseExportFormat('xlsx')).toBeNull();
    expect(parseExportFormat(null)).toBeNull();
  });

  it('date le fichier', () => {
    expect(exportFileName('csv', NOW)).toBe('surfrider-sessions-2026-12-03.csv');
  });
});
