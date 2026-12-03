import { describe, expect, it } from 'vitest';
import { generateMockSessions } from '../mocks/sessions';
import { averageCrowd, computeSpotStats, countBy } from './index';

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

  it('borne le score entre 0 et 100 et trace la provenance', () => {
    const stats = computeSpotStats('x', sessions, { rainMm24h: 500 } as never, new Date('2026-12-03T00:00:00Z'));
    expect(stats.waterQualityScore).toBe(0);
    expect(stats.provenance.sessionIds).toHaveLength(10);
    expect(stats.provenance.computedAt).toBe('2026-12-03T00:00:00.000Z');
    expect(stats.lastReportAt).toBe(stats.provenance.sessionIds.length ? sessions[0].createdAt : null);
  });

  it('gère une liste vide', () => {
    const stats = computeSpotStats('x', [], null);
    expect(stats.lastReportAt).toBeNull();
    expect(stats.topWaste).toEqual([]);
  });
});
