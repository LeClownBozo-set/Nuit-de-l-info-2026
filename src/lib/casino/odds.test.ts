import { describe, expect, it } from 'vitest';
import type { Conditions, SpotStats, SurfSession } from '../types';
import {
  angularDifferenceDeg,
  clampProbability,
  computeHealthRiskOdds,
  computeSpotOdds,
  computeWaveOdds,
  probabilityToDecimalOdds,
  probabilityToFractionalOdds,
} from './odds';

const NOW = new Date('2026-12-03T12:00:00.000Z');

const IDEAL_CONDITIONS: Conditions = {
  spotId: 'hossegor-la-graviere',
  at: '2026-12-03T12:00:00.000Z',
  waveHeightM: 1.5,
  wavePeriodS: 14,
  waveDirDeg: 290,
  windKmh: 12,
  windDirDeg: 100, // offshore par rapport à 290°
  seaTempC: 14,
  tide: {
    nextHigh: '2026-12-03T14:30:00.000Z',
    nextLow: '2026-12-03T20:45:00.000Z',
  },
  rainMm24h: 0,
  origin: 'mock',
};

const POOR_CONDITIONS: Conditions = {
  spotId: 'lacanau-centrale',
  at: '2026-12-03T12:00:00.000Z',
  waveHeightM: 0.3,
  wavePeriodS: 6,
  waveDirDeg: 280,
  windKmh: 28,
  windDirDeg: 275, // onshore soutenu
  seaTempC: 13,
  rainMm24h: 22,
  origin: 'mock',
};

const CLEAN_STATS: SpotStats = {
  spotId: 'hossegor-la-graviere',
  sessionsCount: 10,
  lastReportAt: '2026-12-02T16:00:00.000Z',
  waterQualityScore: 95,
  avgCrowd: { bathers: 2, practitioners: 15, fishingBoats: 0, leisureBoats: 0, sailBoats: 1 },
  topProducts: [],
  topWaste: [],
  provenance: { sessionIds: ['s1'], rule: 'test', computedAt: NOW.toISOString() },
};

const RISKY_STATS: SpotStats = {
  ...CLEAN_STATS,
  waterQualityScore: 30,
};

function makeSessionWithSymptoms(daysAgo: number): SurfSession {
  const created = new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString();
  return {
    id: `s-${daysAgo}`,
    spotId: 'hossegor-la-graviere',
    waterman: 'Maïa',
    practice: 'surf',
    date: created.slice(0, 10),
    startTime: '09:00',
    endTime: '10:30',
    durationMin: 90,
    crowd: { bathers: 0, practitioners: 10, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
    products: [],
    waste: [{ type: 'dechet-sanitaire', count: 2 }],
    symptoms: ['otite', 'irritation'],
    source: 'form',
    createdAt: created,
  };
}

describe('odds — probabilités et cotes de paris', () => {
  it('borne les probabilités entre 0.05 et 0.95 et calcule des cotes valides', () => {
    expect(clampProbability(-1)).toBe(0.05);
    expect(clampProbability(1.5)).toBe(0.95);
    expect(clampProbability(Number.NaN)).toBe(0.5);
    expect(probabilityToDecimalOdds(0.5)).toBe(2);
    expect(probabilityToDecimalOdds(0.25)).toBe(4);
    expect(probabilityToFractionalOdds(0.5)).toBe('1:1');
    expect(probabilityToFractionalOdds(0.2)).toBe('4:1');
    expect(angularDifferenceDeg(350, 10)).toBe(20);
  });

  it('calcule une forte probabilité de bonnes vagues pour une houle propre et offshore', () => {
    const wave = computeWaveOdds(IDEAL_CONDITIONS, NOW);
    expect(wave.probability).toBeGreaterThanOrEqual(0.8);
    expect(wave.decimalOdds).toBeLessThan(1.3);
    expect(wave.ratingLabel).toBe('Conditions idéales');
    expect(wave.factors.length).toBeGreaterThanOrEqual(3);
  });

  it('calcule une faible probabilité pour une houle minuscule avec vent onshore', () => {
    const wave = computeWaveOdds(POOR_CONDITIONS, NOW);
    expect(wave.probability).toBeLessThan(0.2);
    expect(wave.decimalOdds).toBeGreaterThan(5);
    expect(wave.ratingLabel).toBe('Mer peu propice');
  });

  it('gère les conditions nulles sans planter', () => {
    const wave = computeWaveOdds(null, NOW);
    expect(wave.probability).toBe(0.4);
    expect(wave.factors).toHaveLength(1);
  });

  it('augmente fortement P(risque sanitaire) avec forte pluie, mauvais score et symptômes récents', () => {
    const clean = computeHealthRiskOdds(IDEAL_CONDITIONS, CLEAN_STATS, [], NOW);
    const risky = computeHealthRiskOdds(POOR_CONDITIONS, RISKY_STATS, [makeSessionWithSymptoms(2)], NOW);

    expect(clean.probability).toBeLessThan(0.15);
    expect(clean.ratingLabel).toBe('Eau très saine');
    expect(risky.probability).toBeGreaterThanOrEqual(0.75);
    expect(risky.ratingLabel).toBe('Risque sanitaire élevé');
  });

  it('applique le principe de précaution quand la pluie 24 h ou le score d’eau manquent', () => {
    const missing = computeHealthRiskOdds(
      { ...IDEAL_CONDITIONS, rainMm24h: null },
      { ...CLEAN_STATS, waterQualityScore: null },
      [],
      NOW,
    );
    expect(missing.probability).toBeGreaterThan(0.2);
    expect(missing.factors.some((f) => f.includes('manquante'))).toBe(true);
    expect(missing.factors.some((f) => f.includes('insuffisant'))).toBe(true);
  });

  it('ignore les symptômes anciens (> 14 jours) dans le risque sanitaire', () => {
    const oldSession = makeSessionWithSymptoms(30);
    const res = computeHealthRiskOdds(IDEAL_CONDITIONS, CLEAN_STATS, [oldSession], NOW);
    expect(res.factors.some((f) => f.includes('Aucun symptôme récent'))).toBe(true);
  });

  it('produit un verdict complet dans computeSpotOdds', () => {
    const good = computeSpotOdds('hossegor-la-graviere', IDEAL_CONDITIONS, CLEAN_STATS, [], NOW);
    expect(good.tableVerdict).toContain('Tapis conseillé');

    const bad = computeSpotOdds('lacanau-centrale', POOR_CONDITIONS, RISKY_STATS, [makeSessionWithSymptoms(1)], NOW);
    expect(bad.tableVerdict).toContain('Prudence au tapis');
  });
});
