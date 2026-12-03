import { describe, expect, it } from 'vitest';
import { cleanSession, cleanSessions, dryConditions, NOW } from './fixtures';
import {
  computeWaterQuality,
  PENALTY_CAPS,
  RAIN_FALLBACK_MM,
  recencyWeight,
  resolveRain,
  sessionAgeDays,
  WATER_QUALITY_RULE,
} from './waterQuality';

const points = (result: ReturnType<typeof computeWaterQuality>, key: string) =>
  result.penalties.find((p) => p.key === key)?.points;

describe('recencyWeight et sessionAgeDays', () => {
  it('pèse plus les fiches récentes et ignore celles hors fenêtre', () => {
    expect(recencyWeight(0)).toBe(1);
    expect(recencyWeight(7)).toBe(1);
    expect(recencyWeight(8)).toBe(0.5);
    expect(recencyWeight(14)).toBe(0.5);
    expect(recencyWeight(15)).toBe(0.25);
    expect(recencyWeight(30)).toBe(0.25);
    expect(recencyWeight(31)).toBe(0);
    expect(recencyWeight(-1)).toBe(0);
  });

  it("calcule l'âge en jours calendaires", () => {
    expect(sessionAgeDays(cleanSession({ date: '2026-12-03' }), NOW)).toBe(0);
    expect(sessionAgeDays(cleanSession({ date: '2026-11-26' }), NOW)).toBe(7);
  });
});

describe('resolveRain', () => {
  it('utilise la pluie mesurée', () => {
    expect(resolveRain(dryConditions({ rainMm24h: 12 }))).toEqual({ mm: 12, mode: 'measured' });
    expect(resolveRain(dryConditions({ rainMm24h: 12 }), true)).toEqual({ mm: 12, mode: 'measured' });
  });

  it('se replie sur une valeur prudente si la pluie ou les conditions manquent', () => {
    expect(resolveRain(dryConditions({ rainMm24h: null }))).toEqual({ mm: RAIN_FALLBACK_MM, mode: 'fallback' });
    expect(resolveRain(null)).toEqual({ mm: RAIN_FALLBACK_MM, mode: 'fallback' });
  });

  it('compte 0 mm en mode naïf', () => {
    expect(resolveRain(null, true)).toEqual({ mm: 0, mode: 'missing-as-zero' });
  });
});

describe('computeWaterQuality', () => {
  it('donne 100 à un spot propre, sec et désert', () => {
    const result = computeWaterQuality(cleanSessions(3), dryConditions(), NOW);
    expect(result.score).toBe(100);
    expect(result.penalties.every((p) => p.points === 0)).toBe(true);
  });

  it('refuse de noter avec moins de 3 fiches dans la fenêtre', () => {
    const old = cleanSession({ id: 'old', date: '2026-10-01' });
    const result = computeWaterQuality([...cleanSessions(2), old], dryConditions(), NOW);
    expect(result.score).toBeNull();
    expect(result.penalties).toEqual([]);
    expect(result.usedSessions.map((s) => s.id)).not.toContain('old');
  });

  it('retire 1 point par déchet pondéré, uniquement sur 14 jours', () => {
    const sessions = [
      ...cleanSessions(2),
      cleanSession({ id: 'w-recent', waste: [{ type: 'plastique', count: 3 }] }),
      cleanSession({ id: 'w-mid', date: '2026-11-23', waste: [{ type: 'megots', count: 4 }] }),
      cleanSession({ id: 'w-old', date: '2026-11-15', waste: [{ type: 'megots', count: 10 }] }),
    ];
    const result = computeWaterQuality(sessions, dryConditions(), NOW);
    // 3×1 + 4×0,5 = 5 déchets pondérés → −5 ; la fiche de 18 jours ne compte pas pour les déchets.
    expect(points(result, 'waste')).toBe(5);
    expect(result.score).toBe(95);
  });

  it('plafonne la pénalité déchets', () => {
    const result = computeWaterQuality(cleanSessions(3, { waste: [{ type: 'plastique', count: 50 }] }), dryConditions(), NOW);
    expect(points(result, 'waste')).toBe(PENALTY_CAPS.waste);
  });

  it('retient le symptôme le plus lourd, pondéré par la récence', () => {
    const sessions = [
      ...cleanSessions(2, { symptoms: ['irritation'] }),
      cleanSession({ id: 'g', date: '2026-11-23', symptoms: ['gastro'] }),
    ];
    // gastro 25 × 0,5 = 12,5 > irritation 10 × 1
    expect(points(computeWaterQuality(sessions, dryConditions(), NOW), 'symptoms')).toBe(12.5);
  });

  it('retire 1 point par mm de pluie, plafonné, et signale le repli', () => {
    const wet = computeWaterQuality(cleanSessions(3), dryConditions({ rainMm24h: 50 }), NOW);
    expect(points(wet, 'rain')).toBe(PENALTY_CAPS.rain);
    const missing = computeWaterQuality(cleanSessions(3), dryConditions({ rainMm24h: null }), NOW);
    expect(missing.rainMode).toBe('fallback');
    expect(missing.rainUsedMm).toBe(RAIN_FALLBACK_MM);
    expect(missing.score).toBe(100 - RAIN_FALLBACK_MM);
    expect(missing.penalties.find((p) => p.key === 'rain')?.label).toContain('repli');
  });

  it('pénalise la densité de produits chimiques déclarés', () => {
    const sessions = [cleanSession({ id: 'p', products: ['essence', 'creme-solaire', 'maquillage'] }), ...cleanSessions(2)];
    // (3 + 1 + 0) / 3 fiches = 1,333 → ×2 = 2,7
    expect(points(computeWaterQuality(sessions, dryConditions(), NOW), 'chemicals')).toBe(2.7);
  });

  it('pénalise la fréquentation moyenne', () => {
    const crowd = { bathers: 20, practitioners: 10, fishingBoats: 1, leisureBoats: 1, sailBoats: 0 };
    // 30 personnes / 10 + 2 bateaux = 5
    expect(points(computeWaterQuality(cleanSessions(3, { crowd }), dryConditions(), NOW), 'crowd')).toBe(5);
  });

  it('plafonne chaque pénalité dans le pire cas', () => {
    const worst = cleanSessions(3, {
      waste: [{ type: 'hydrocarbures', count: 100 }],
      symptoms: ['gastro'],
      products: ['essence', 'peintures', 'engrais-pesticides', 'creme-solaire', 'cigarette'],
      crowd: { bathers: 500, practitioners: 500, fishingBoats: 50, leisureBoats: 50, sailBoats: 50 },
    });
    const result = computeWaterQuality(worst, dryConditions({ rainMm24h: 100 }), NOW);
    expect(result.score).toBe(5);
    const sum = Object.values(PENALTY_CAPS).reduce((a, b) => a + b, 0);
    expect(result.penalties.reduce((a, p) => a + p.points, 0)).toBe(sum);
  });

  it('trie les fiches utilisées de la plus récente à la plus ancienne', () => {
    const result = computeWaterQuality(cleanSessions(3), dryConditions(), NOW);
    expect(result.usedSessions.map((s) => s.id)).toEqual(['c-3', 'c-2', 'c-1']);
  });

  it('documente la règle en clair', () => {
    expect(WATER_QUALITY_RULE).toContain('100 points');
    expect(WATER_QUALITY_RULE).toContain('données insuffisantes');
  });
});
