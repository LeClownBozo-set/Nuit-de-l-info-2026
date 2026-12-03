import { afterEach, describe, expect, it } from 'vitest';
import { setAiClient } from '@/lib/ai';
import { askProductAction, digestReviewsAction } from './actions';
import { clearReviewCache } from './reviews';

afterEach(() => {
  setAiClient(undefined);
  clearReviewCache();
});

describe('digestReviewsAction', () => {
  it('refuse une entrée invalide ou un article inconnu', async () => {
    expect(await digestReviewsAction({ productId: 'x', level: 'champion' })).toBeNull();
    expect(await digestReviewsAction({ productId: 'inconnu', level: 'debutant' })).toBeNull();
  });

  it('ignore un usage qui n’existe pas dans les avis', async () => {
    setAiClient(null);
    const digest = await digestReviewsAction({ productId: 'velo-gravel-grvl-af', level: 'confirme', usage: 'Mars' });
    expect(digest?.summary).toMatch(/^\d avis de personnes qui pratiquent régulièrement :/);
  });

  it('filtre par un usage connu', async () => {
    setAiClient(null);
    const digest = await digestReviewsAction({ productId: 'velo-gravel-grvl-af', level: 'confirme', usage: 'gravel' });
    expect(digest?.summary).toContain('(gravel)');
  });
});

describe('askProductAction', () => {
  it('refuse une question trop courte ou un article inconnu', async () => {
    expect(await askProductAction({ productId: 'chaussettes-rs-100', question: ' ?' })).toBeNull();
    expect(await askProductAction({ productId: 'inconnu', question: 'Quelle taille ?' })).toBeNull();
  });

  it('répond à partir de la fiche', async () => {
    setAiClient(null);
    const answer = await askProductAction({ productId: 'velo-gravel-grvl-af', question: 'Quelle taille de roue ?' });
    expect(answer?.excerpts[0]).toContain('Taille de roue');
  });
});
