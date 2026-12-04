import type { Conditions, Spot } from '../types';
import { seededRandom } from './random';

function hashString(value: string): number {
  let h = 0;
  for (const ch of value) h = Math.trunc(Math.imul(h, 31) + ch.charCodeAt(0));
  return h;
}

/** Conditions de démo, stables pour un spot et une heure donnés. */
export function mockConditions(spot: Spot, now = new Date()): Conditions {
  const hour = new Date(now);
  hour.setMinutes(0, 0, 0);
  const rand = seededRandom(hashString(spot.id) + hour.getTime() / 3_600_000);
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    spotId: spot.id,
    at: hour.toISOString(),
    waveHeightM: round1(0.5 + rand() * 2.5),
    wavePeriodS: Math.round(7 + rand() * 9),
    waveDirDeg: Math.round(260 + rand() * 60),
    windKmh: Math.round(rand() * 35),
    windDirDeg: Math.round(rand() * 360),
    seaTempC: round1(12 + rand() * 4),
    tide: {
      nextHigh: new Date(hour.getTime() + (1 + rand() * 5) * 3_600_000).toISOString(),
      nextLow: new Date(hour.getTime() + (1 + rand() * 5) * 3_600_000 + 6.2 * 3_600_000).toISOString(),
    },
    rainMm24h: round1(rand() < 0.6 ? 0 : rand() * 20),
    origin: 'mock',
  };
}
