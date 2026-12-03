import { afterEach, describe, expect, it, vi } from 'vitest';
import { setAiClient } from '@/lib/ai';
import { clearReviewCache, digestReviews, digestWithoutAi, rankReviews, usagesOf } from './reviews';
import { makeProduct } from './test-utils';
import type { ProductReview } from './types';

const REVIEWS: ProductReview[] = [
  { author: 'A', level: 'confirme', usage: 'gravel', rating: 5, text: 'Très précis. Roues lourdes.' },
  { author: 'B', level: 'debutant', usage: 'velotaf', rating: 4, text: 'Confortable sous la pluie.' },
  { author: 'C', level: 'debutant', usage: 'gravel', rating: 2, text: 'Montage difficile. Notice floue.' },
  { author: 'D', level: 'confirme', usage: 'velotaf', rating: 3, text: 'Pneus lents sur route.' },
];
const PRODUCT = makeProduct({ id: 'velo-test', reviews: REVIEWS });

afterEach(() => {
  setAiClient(undefined);
  clearReviewCache();
});

describe('usagesOf et rankReviews', () => {
  it('liste les usages sans doublon', () => {
    expect(usagesOf(PRODUCT)).toEqual(['gravel', 'velotaf']);
  });

  it('place d’abord le même usage, puis le même niveau, puis la meilleure note', () => {
    const ranked = rankReviews(REVIEWS, { level: 'debutant', usage: 'gravel' }).map((r) => r.author);
    expect(ranked).toEqual(['C', 'A', 'B', 'D']);
  });
});

describe('digestWithoutAi', () => {
  it('résume les avis du profil du lecteur', () => {
    const digest = digestWithoutAi(PRODUCT, { level: 'debutant' });
    expect(digest.summary).toBe('2 avis de personnes qui débutent : 3/5 en moyenne.');
    expect(digest.pros).toEqual(['Confortable sous la pluie.']);
    expect(digest.cons).toEqual(['Montage difficile.']);
    expect(digest.source).toBe('regles');
  });

  it('se rabat sur tous les avis quand aucun ne correspond', () => {
    const digest = digestWithoutAi(PRODUCT, { level: 'confirme', usage: 'bikepacking' });
    expect(digest.summary).toBe('Aucun avis de personnes qui pratiquent régulièrement (bikepacking). Moyenne de tous les avis : 3,5/5.');
    expect(digest.pros).toHaveLength(2);
  });
});

describe('digestReviews', () => {
  it('garde la synthèse sans IA si la clé manque', async () => {
    setAiClient(null);
    const digest = await digestReviews(PRODUCT, { level: 'debutant' }, 'expert');
    expect(digest.source).toBe('regles');
  });

  it('garde la synthèse sans IA si la réponse n’a pas le format attendu', async () => {
    setAiClient({ generate: async () => '{"summary": 3}' });
    expect((await digestReviews(PRODUCT, { level: 'debutant' }, 'expert')).source).toBe('regles');
  });

  it('applique la synthèse et l’ordre de l’IA, en ignorant les index invalides', async () => {
    const generate = vi.fn(async (prompt: string) => {
      expect(prompt).toContain('ton technique et précis');
      expect(prompt).toContain('[2] niveau debutant, usage gravel, note 2/5');
      return JSON.stringify({ summary: 'Bon vélo.', pros: ['p1', 'p2', 'p3', 'p4'], cons: [], order: [3, 3, 9, 0] });
    });
    setAiClient({ generate });
    const digest = await digestReviews(PRODUCT, { level: 'debutant', usage: 'gravel' }, 'expert');
    expect(digest).toMatchObject({ summary: 'Bon vélo.', pros: ['p1', 'p2', 'p3'], cons: [], source: 'ia' });
    expect(digest.reviews.map((r) => r.author)).toEqual(['D', 'A', 'C', 'B']);
  });

  it('ne rappelle pas l’IA pour un lecteur déjà résumé', async () => {
    const generate = vi.fn(async () => JSON.stringify({ summary: 'ok', pros: [], cons: [], order: [] }));
    setAiClient({ generate });
    await digestReviews(PRODUCT, { level: 'confirme' }, 'simple');
    await digestReviews(PRODUCT, { level: 'confirme' }, 'simple');
    expect(generate).toHaveBeenCalledTimes(1);
  });
});
