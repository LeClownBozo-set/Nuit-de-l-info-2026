import { describe, expect, it } from 'vitest';
import type { CroupierDeal } from './croupier';
import { getOrCreateWallet, WELCOME_TOKENS, type StorageLike } from './storage';
import { placeSpotBet, resolveSpotBet } from './bets';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

const BLUFF_DEAL: CroupierDeal = {
  spotId: 'hossegor-la-graviere',
  spotName: 'La Gravière',
  message: 'Tapis les yeux fermés, vagues parfaites !',
  isBluff: true,
  bluffDirection: 'optimistic',
  bluffRevealExplanation: 'C’était un BLUFF optimiste (1 chance sur 4) !',
  usedAi: false,
  odds: {
    spotId: 'hossegor-la-graviere',
    computedAt: '2026-12-03T12:00:00.000Z',
    goodWaves: {
      probability: 0.35,
      percent: 35,
      decimalOdds: 2.86,
      fractionalOdds: '2:1',
      ratingLabel: 'Conditions capricieuses',
      factors: ['Petite houle'],
    },
    healthRisk: {
      probability: 0.52,
      percent: 52,
      decimalOdds: 1.92,
      fractionalOdds: '1:1',
      ratingLabel: 'Vigilance modérée',
      factors: ['Pluie modérée'],
    },
    tableVerdict: 'Table jouable',
  },
  generatedAt: '2026-12-03T12:00:00.000Z',
};

describe('bets — Je suis / Je me couche et révélation au débrief', () => {
  it('enregistre un pari et révèle le bluff au débrief avec bonus quand le bluff est déjoué', () => {
    const storage = createMemoryStorage();
    const { bet } = placeSpotBet(BLUFF_DEAL, 'Noé', 'fold', storage, new Date('2026-12-03T12:00:00.000Z'));

    expect(bet.choice).toBe('fold');
    expect(bet.resolvedAt).toBeUndefined();

    const resolved = resolveSpotBet(
      bet.id,
      'Noé',
      { goodWavesFelt: false, symptomsReported: false },
      storage,
      new Date('2026-12-03T13:30:00.000Z'),
    );

    expect(resolved.bonusTokens).toBe(10); // Bluff optimiste évité en choisissant "Je me couche"
    expect(resolved.criticalReadLesson).toContain('BLUFF optimiste');
    expect(resolved.summary).toContain('Je me couche');
    expect(getOrCreateWallet(resolved.state, 'Noé').wallet.tokens).toBe(WELCOME_TOKENS + 10);

    // Idempotence si résolu deux fois
    const again = resolveSpotBet(bet.id, 'Noé', undefined, storage);
    expect(again.bonusTokens).toBe(10);
    expect(getOrCreateWallet(again.state, 'Noé').wallet.tokens).toBe(WELCOME_TOKENS + 10);
  });

  it('gère un pari introuvable proprement', () => {
    const storage = createMemoryStorage();
    const missing = resolveSpotBet('inexistant', 'Noé', undefined, storage);
    expect(missing.bet).toBeNull();
    expect(missing.bonusTokens).toBe(0);
  });
});
