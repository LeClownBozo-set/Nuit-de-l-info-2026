import { describe, expect, it } from 'vitest';
import type { Spot } from '../types';
import { cleanSession, cleanSessions, dryConditions, NOW } from './fixtures';
import { qualityHeadline, scoreableSpotIds, spotQualityRows } from './spotQuality';

const spots: Spot[] = [
  { id: 'a', name: 'Alpha', city: 'Anglet', lat: 0, lon: 0 },
  { id: 'b', name: 'Bravo', city: 'Biarritz', lat: 0, lon: 0 },
  { id: 'c', name: 'Charlie', city: 'Capbreton', lat: 0, lon: 0 },
];

describe('spotQualityRows', () => {
  const sessions = [
    ...cleanSessions(3, { spotId: 'a' }),
    ...cleanSessions(3, { spotId: 'b', waste: [{ type: 'plastique', count: 5 }] }),
    cleanSession({ id: 'c-dup-src', spotId: 'b', waterman: 'W1', createdAt: '2026-12-03T23:00:00.000Z' }),
    cleanSession({ id: 'c-1', spotId: 'c' }),
  ];
  const conditions = new Map([
    ['a', dryConditions()],
    ['b', dryConditions()],
  ]);
  const rows = spotQualityRows(spots, sessions, conditions, NOW);

  it('classe les spots du plus dégradé au meilleur, les spots sans score à la fin', () => {
    expect(rows.map((r) => r.spotId)).toEqual(['b', 'a', 'c']);
    expect(rows.map((r) => r.score)).toEqual([85, 100, null]);
  });

  it('compte les fiches utilisées et les anomalies hors météo', () => {
    expect(rows[0]).toMatchObject({ usedCount: 3, anomaliesCount: 1, lastReportAt: '2026-12-03T23:00:00.000Z' });
    expect(rows[2]).toMatchObject({ usedCount: 1, anomaliesCount: 0 });
  });

  it('retient le relevé le plus récent quel que soit l’ordre des fiches', () => {
    const [row] = spotQualityRows([spots[0]], [...cleanSessions(3, { spotId: 'a' })].reverse(), new Map(), NOW);
    expect(row.lastReportAt).toBe('2026-12-03T12:00:00.000Z');
  });

  it('gère un spot sans aucune fiche', () => {
    const [row] = spotQualityRows([spots[0]], [], new Map(), NOW);
    expect(row).toMatchObject({ score: null, usedCount: 0, lastReportAt: null });
  });

  it('départage les égalités par nom', () => {
    const tied = spotQualityRows(spots, [], new Map(), NOW);
    expect(tied.map((r) => r.name)).toEqual(['Alpha', 'Bravo', 'Charlie']);
  });
});

describe('qualityHeadline', () => {
  it('nomme le spot le plus dégradé', () => {
    const rows = spotQualityRows(spots, [...cleanSessions(3, { spotId: 'a' })], new Map([['a', dryConditions()]]), NOW);
    expect(qualityHeadline(rows)).toBe("Alpha (Anglet) a l'eau la plus dégradée : 100/100 ; 2 spots sans assez de fiches");
    expect(qualityHeadline(rows.slice(0, 2))).toContain('; 1 spot sans assez de fiches');
    expect(qualityHeadline(rows.slice(0, 1))).toBe("Alpha (Anglet) a l'eau la plus dégradée : 100/100");
  });

  it('le dit quand aucun spot ne peut être noté', () => {
    expect(qualityHeadline([])).toContain('Pas encore assez de fiches');
  });
});

describe('scoreableSpotIds', () => {
  it('ne garde que les spots avec au moins 3 fiches fiables', () => {
    const sessions = [
      ...cleanSessions(3, { spotId: 'a' }),
      ...cleanSessions(2, { spotId: 'b' }),
      cleanSession({ id: 'b-bad', spotId: 'b', waterman: 'X', durationMin: -5 }),
    ];
    expect(scoreableSpotIds(spots, sessions, NOW)).toEqual(['a']);
  });
});
