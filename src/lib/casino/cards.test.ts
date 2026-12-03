import { describe, expect, it } from 'vitest';
import { seededRandom } from '../mocks/random';
import { getOrCreateWallet, WELCOME_TOKENS, writeCasinoState, updateWallet, createInitialStorageState, type StorageLike } from './storage';
import {
  BOOSTER_COST,
  BOOSTER_SIZE,
  CASINO_CARDS,
  CATEGORY_JACKPOT_BONUS,
  drawBoosterPack,
  drawRarity,
  FULL_ALBUM_JACKPOT_BONUS,
  getCollectionProgress,
  openBoosterPack,
  RARITY_PROBABILITIES,
  recycleDuplicateCards,
} from './cards';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('cards — catalogue sourcé, probabilités de tirage et jackpot', () => {
  it('contient 18 cartes sourcées avec des probabilités dont la somme vaut 1', () => {
    expect(CASINO_CARDS).toHaveLength(18);
    const totalProb =
      RARITY_PROBABILITIES.commune + RARITY_PROBABILITIES.rare + RARITY_PROBABILITIES.legendaire;
    expect(totalProb).toBeCloseTo(1, 5);

    for (const card of CASINO_CARDS) {
      expect(card.fact.length).toBeGreaterThan(30);
      expect(card.source.length).toBeGreaterThan(5);
    }
  });

  it('respecte les probabilités affichées sur un tirage à graine déterministe', () => {
    const rand = seededRandom(2026);
    const counts = { commune: 0, rare: 0, legendaire: 0 };
    const draws = 6000;

    for (let i = 0; i < draws; i++) {
      counts[drawRarity(rand)] += 1;
    }

    expect(counts.commune / draws).toBeCloseTo(RARITY_PROBABILITIES.commune, 1);
    expect(counts.rare / draws).toBeCloseTo(RARITY_PROBABILITIES.rare, 1);
    expect(counts.legendaire / draws).toBeCloseTo(RARITY_PROBABILITIES.legendaire, 1);
  });

  it('tire exactement 3 cartes par booster avec un PRNG à graine reproductible', () => {
    const packA = drawBoosterPack(seededRandom(99));
    const packB = drawBoosterPack(seededRandom(99));
    expect(packA).toHaveLength(BOOSTER_SIZE);
    expect(packA.map((c) => c.id)).toEqual(packB.map((c) => c.id));
  });

  it('détecte la complétion de catégorie et l’album complet (Jackpot)', () => {
    const onlySpots: Record<string, number> = {};
    for (const card of CASINO_CARDS.filter((c) => c.category === 'spot')) {
      onlySpots[card.id] = 2;
    }
    const partial = getCollectionProgress(onlySpots);
    expect(partial.completedCategories).toEqual(['spot']);
    expect(partial.isFullAlbumComplete).toBe(false);
    expect(partial.duplicateCopies).toBe(6);

    const full: Record<string, number> = {};
    for (const card of CASINO_CARDS) {
      full[card.id] = 1;
    }
    const complete = getCollectionProgress(full);
    expect(complete.completedCategories).toHaveLength(3);
    expect(complete.isFullAlbumComplete).toBe(true);
  });

  it('débite les jetons à l’ouverture, accorde le jackpot et recycle les doublons', () => {
    const storage = createMemoryStorage();
    const res = openBoosterPack('Maïa', { storage, rand: seededRandom(77) });
    expect(res.ok).toBe(true);
    expect(res.cards).toHaveLength(BOOSTER_SIZE);
    expect(getOrCreateWallet(res.state, 'Maïa').wallet.tokens).toBe(WELCOME_TOKENS - BOOSTER_COST);

    // Deuxième ouverture impossible avec seulement 5 jetons restants
    const denied = openBoosterPack('Maïa', { storage, rand: seededRandom(78) });
    expect(denied.ok).toBe(false);

    // Simule un album complet sauf une carte + assez de jetons pour déclencher le jackpot
    const nearFull: Record<string, number> = {};
    for (const card of CASINO_CARDS.slice(1)) {
      nearFull[card.id] = 2;
    }
    let seeded = createInitialStorageState();
    seeded = updateWallet(seeded, 'JackpotSurfer', (w) => ({
      ...w,
      tokens: 100,
      collection: nearFull,
      jackpotsClaimed: ['cat:espece', 'cat:pollution'],
    }));
    writeCasinoState(seeded, storage);

    // Vérifie le recyclage de doublons
    const recycled = recycleDuplicateCards('JackpotSurfer', { storage });
    expect(recycled.recycledCount).toBe(17);
    expect(recycled.tokensGained).toBe(17 * 5);

    // Ouvre un booster avec une graine contrôlée qui tire la 1ère carte commune ('spot-cote-basques')
    const jackpotOpen = openBoosterPack('JackpotSurfer', {
      storage,
      rand: () => 0.01,
    });
    expect(jackpotOpen.ok).toBe(true);
    expect(jackpotOpen.newlyClaimedJackpots).toContain('cat:spot');
    expect(jackpotOpen.newlyClaimedJackpots).toContain('album:full');
    expect(jackpotOpen.jackpotTokensAwarded).toBe(CATEGORY_JACKPOT_BONUS + FULL_ALBUM_JACKPOT_BONUS);
  });
});
