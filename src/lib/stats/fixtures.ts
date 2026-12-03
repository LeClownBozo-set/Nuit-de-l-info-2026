import { makeSession } from '../data/test-utils';
import type { Conditions, SurfSession } from '../types';

/** Outils de test de src/lib/stats : fiches « propres » pour des calculs faciles à vérifier à la main. */

export const NOW = new Date('2026-12-03T18:00:00Z');

export function cleanSession(over: Partial<SurfSession> = {}): SurfSession {
  return makeSession({
    crowd: { bathers: 0, practitioners: 0, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
    products: [],
    waste: [],
    symptoms: [],
    ...over,
  });
}

/** n fiches propres du jour, avec des ids et des watermen distincts. */
export function cleanSessions(n: number, over: Partial<SurfSession> = {}): SurfSession[] {
  return Array.from({ length: n }, (_, i) =>
    cleanSession({ id: `c-${i + 1}`, waterman: `W${i + 1}`, createdAt: `2026-12-03T1${i}:00:00.000Z`, ...over }),
  );
}

export function dryConditions(over: Partial<Conditions> = {}): Conditions {
  return {
    spotId: 'hossegor-la-graviere',
    at: NOW.toISOString(),
    waveHeightM: 1.5,
    wavePeriodS: 10,
    waveDirDeg: 290,
    windKmh: 10,
    windDirDeg: 90,
    rainMm24h: 0,
    origin: 'mock',
    ...over,
  };
}
