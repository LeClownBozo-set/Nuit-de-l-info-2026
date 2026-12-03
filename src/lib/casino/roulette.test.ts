import { describe, expect, it } from 'vitest';
import { seededRandom } from '../mocks/random';
import { MOCK_SPOTS } from '../mocks/spots';
import { getOrCreateWallet, WELCOME_TOKENS, type StorageLike } from './storage';
import { pickSpotOfTheDay, spinDailySpotRoulette } from './roulette';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('roulette des spots du jour', () => {
  it('sélectionne un spot et un bonus de manière reproductible avec une graine', () => {
    const a = pickSpotOfTheDay(MOCK_SPOTS, seededRandom(42));
    const b = pickSpotOfTheDay(MOCK_SPOTS, seededRandom(42));
    expect(a.spot.id).toBe(b.spot.id);
    expect(a.bonusTokens).toBe(b.bonusTokens);
    expect(a.bonusTokens).toBeGreaterThanOrEqual(10);
  });

  it('limite à un tour gratuit par jour et par waterman', () => {
    const storage = createMemoryStorage();
    const today = new Date('2026-12-03T18:00:00.000Z');
    const first = spinDailySpotRoulette('Inès', MOCK_SPOTS, {
      storage,
      rand: seededRandom(7),
      now: today,
    });

    expect(first.ok).toBe(true);
    expect(first.alreadySpunToday).toBe(false);
    expect(first.bonusTokens).toBeGreaterThan(0);
    expect(getOrCreateWallet(first.state, 'Inès').wallet.tokens).toBe(WELCOME_TOKENS + first.bonusTokens);

    const second = spinDailySpotRoulette('Inès', MOCK_SPOTS, {
      storage,
      rand: seededRandom(8),
      now: today,
    });
    expect(second.ok).toBe(false);
    expect(second.alreadySpunToday).toBe(true);
    expect(second.spot?.id).toBe(first.spot?.id);

    // Le lendemain, un nouveau tour est permis
    const tomorrow = new Date('2026-12-04T09:00:00.000Z');
    const nextDay = spinDailySpotRoulette('Inès', MOCK_SPOTS, {
      storage,
      rand: seededRandom(9),
      now: tomorrow,
    });
    expect(nextDay.ok).toBe(true);
  });
});
