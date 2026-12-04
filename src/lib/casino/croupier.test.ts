import { afterEach, describe, expect, it } from 'vitest';
import { setAiClient } from '../ai';
import { seededRandom } from '../mocks/random';
import type { SpotOddsResult } from './odds';
import {
  BLUFF_PROBABILITY,
  buildFallbackCroupierMessage,
  generateCroupierAdvice,
  pickBluffDirection,
  shouldBluff,
} from './croupier';

const SAMPLE_ODDS: SpotOddsResult = {
  spotId: 'biarritz-cote-des-basques',
  computedAt: '2026-12-03T12:00:00.000Z',
  goodWaves: {
    probability: 0.72,
    percent: 72,
    decimalOdds: 1.39,
    fractionalOdds: '2:5',
    ratingLabel: 'Conditions idéales',
    factors: ['Houle solide (1.4 m)', 'Longue période propre (13 s)', 'Vent offshore favorable (11 km/h)'],
  },
  healthRisk: {
    probability: 0.14,
    percent: 14,
    decimalOdds: 7.14,
    fractionalOdds: '6:1',
    ratingLabel: 'Eau très saine',
    factors: ['Temps sec sur les dernières 24 h (0 mm)', 'Score qualité d’eau Surfrider : 92/100'],
  },
  tableVerdict: 'Tapis conseillé : belles cotes pour la session',
};

const MEDIOCRE_ODDS: SpotOddsResult = {
  ...SAMPLE_ODDS,
  goodWaves: { ...SAMPLE_ODDS.goodWaves, probability: 0.25, percent: 25, decimalOdds: 4 },
  healthRisk: { ...SAMPLE_ODDS.healthRisk, probability: 0.65, percent: 65, decimalOdds: 1.54 },
};

describe('croupier IA et bluff (1 sur 4)', () => {
  afterEach(() => {
    setAiClient(undefined);
  });

  it('bluffe environ 1 fois sur 4 avec un générateur à graine', () => {
    const rand = seededRandom(12345);
    const trials = 4000;
    let bluffs = 0;
    for (let i = 0; i < trials; i++) {
      if (shouldBluff(rand)) bluffs += 1;
    }
    const rate = bluffs / trials;
    expect(rate).toBeGreaterThan(BLUFF_PROBABILITY - 0.03);
    expect(rate).toBeLessThan(BLUFF_PROBABILITY + 0.03);
  });

  it('choisit une direction de bluff cohérente à contre-courant', () => {
    expect(pickBluffDirection(SAMPLE_ODDS, seededRandom(1))).toBe('alarmist');
    expect(pickBluffDirection(MEDIOCRE_ODDS, seededRandom(1))).toBe('optimistic');
  });

  it('utilise Gemini côté serveur quand disponible et limite à 2 phrases', async () => {
    setAiClient({
      generate: async () =>
        'Mesdames et messieurs, les jeux sont faits sur la Côte des Basques. Posez vos jetons sur la série de 13 secondes ! Une troisième phrase ignorée.',
    });
    const deal = await generateCroupierAdvice(
      { id: 'biarritz-cote-des-basques', name: 'Côte des Basques' },
      SAMPLE_ODDS,
      { rand: () => 0.9 }, // pas de bluff
    );

    expect(deal.usedAi).toBe(true);
    expect(deal.isBluff).toBe(false);
    expect(deal.bluffDirection).toBe('none');
    expect(deal.message).toBe(
      'Mesdames et messieurs, les jeux sont faits sur la Côte des Basques. Posez vos jetons sur la série de 13 secondes !',
    );
    expect(deal.message).not.toContain('troisième phrase');
    expect(deal.bluffRevealExplanation).toContain('honnête');
  });

  it('ignore les points orphelins en tête et préserve une réponse IA sans ponctuation', async () => {
    setAiClient({
      generate: async () => '.. Foncez sur la Côte des Basques sans attendre .  Belle série en approche ! Ignorer ceci.',
    });
    const withOrphanDots = await generateCroupierAdvice(
      { id: 'biarritz-cote-des-basques', name: 'Côte des Basques' },
      SAMPLE_ODDS,
      { rand: () => 0.9 },
    );

    expect(withOrphanDots.usedAi).toBe(true);
    expect(withOrphanDots.message).toBe('Foncez sur la Côte des Basques sans attendre . Belle série en approche !');

    setAiClient({
      generate: async () => '  Houle propre   et   vent offshore sur la Côte des Basques  ',
    });
    const withoutPunctuation = await generateCroupierAdvice(
      { id: 'biarritz-cote-des-basques', name: 'Côte des Basques' },
      SAMPLE_ODDS,
      { rand: () => 0.9 },
    );

    expect(withoutPunctuation.usedAi).toBe(true);
    expect(withoutPunctuation.message).toBe('Houle propre et vent offshore sur la Côte des Basques');
  });

  it('bascule sur des phrases types de repli si la clé manque ou échoue', async () => {
    setAiClient(null);
    const deal = await generateCroupierAdvice(
      { id: 'biarritz-cote-des-basques', name: 'Côte des Basques' },
      SAMPLE_ODDS,
      { rand: () => 0.1 }, // bluff (< 0.25)
    );

    expect(deal.usedAi).toBe(false);
    expect(deal.isBluff).toBe(true);
    expect(deal.bluffDirection).toBe('alarmist');
    expect(deal.message).toContain('Côte des Basques');
    expect(deal.bluffRevealExplanation).toContain('BLUFF alarmiste');
  });

  it('génère des messages de repli distincts pour bluff optimiste et risque élevé', () => {
    const opt = buildFallbackCroupierMessage('La Gravière', MEDIOCRE_ODDS, true, 'optimistic');
    const riskyHonest = buildFallbackCroupierMessage('La Gravière', MEDIOCRE_ODDS, false, 'none');
    expect(opt).toContain('jackpot');
    expect(riskyHonest).toContain('65 %');
  });
});
