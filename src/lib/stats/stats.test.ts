import { describe, expect, it } from 'vitest';
import { generateMockSessions } from '../mocks/sessions';
import { cleanSession, cleanSessions, dryConditions, NOW } from './fixtures';
import { averageCrowd, computeSpotStats, countBy } from './index';
import { WATER_QUALITY_RULE } from './waterQuality';

describe('stats socle', () => {
  const sessions = generateMockSessions(10);

  it('compte et trie par fréquence', () => {
    expect(countBy(['a', 'b', 'a'])).toEqual([
      { key: 'a', count: 2 },
      { key: 'b', count: 1 },
    ]);
  });

  it('moyenne de fréquentation nulle sans session', () => {
    expect(averageCrowd([]).bathers).toBe(0);
    expect(averageCrowd(sessions).practitioners).toBeGreaterThan(0);
  });

  it('refuse de noter avec moins de 3 fiches', () => {
    const stats = computeSpotStats('x', sessions.slice(0, 2), null);
    expect(stats.waterQualityScore).toBeNull();
    expect(stats.sessionsCount).toBe(2);
  });

  it('note avec la règle documentée et trace la provenance des seules fiches retenues', () => {
    const fresh = cleanSessions(3);
    const old = cleanSession({ id: 'old', date: '2026-09-01', createdAt: '2026-09-01T10:00:00.000Z' });
    const stats = computeSpotStats('x', [old, ...fresh], dryConditions(), NOW);
    expect(stats.waterQualityScore).toBe(100);
    expect(stats.sessionsCount).toBe(4);
    expect(stats.provenance.sessionIds).toEqual(['c-3', 'c-2', 'c-1']);
    expect(stats.provenance.rule).toBe(WATER_QUALITY_RULE);
    expect(stats.provenance.computedAt).toBe(NOW.toISOString());
    expect(stats.lastReportAt).toBe(fresh[2].createdAt);
  });

  it('exclut doublons et relevés incohérents avant de noter', () => {
    const fresh = cleanSessions(3);
    const dup = { ...fresh[0], id: 'dup', createdAt: '2026-12-03T23:00:00.000Z' };
    const bad = cleanSession({ id: 'bad', waterman: 'X', durationMin: -10 });
    const stats = computeSpotStats('x', [...fresh, dup, bad], dryConditions(), NOW);
    expect(stats.sessionsCount).toBe(5);
    expect(stats.provenance.sessionIds).toEqual(['c-3', 'c-2', 'c-1']);
  });

  it('gère une liste vide', () => {
    const stats = computeSpotStats('x', [], null);
    expect(stats.lastReportAt).toBeNull();
    expect(stats.topWaste).toEqual([]);
  });
});
