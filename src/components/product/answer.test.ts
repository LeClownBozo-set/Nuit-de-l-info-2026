import { afterEach, describe, expect, it, vi } from 'vitest';
import { getProduct } from '@/data/products';
import { setAiClient } from '@/lib/ai';
import { answerQuestion, answerWithoutAi, keywords, searchSheet, sheetPassages } from './answer';
import type { CatalogProduct } from './types';

function product(id: string): CatalogProduct {
  const found = getProduct(id);
  if (!found) throw new Error(id);
  return found;
}

afterEach(() => setAiClient(undefined));

describe('keywords', () => {
  it('ignore accents, casse, mots vides et pluriels simples', () => {
    expect(keywords('Quelles TAILLES pour les pieds ?')).toEqual(['taille', 'pied']);
    expect(keywords('Épaisseur conseillée')).toEqual(['epaisseur', 'conseillee']);
  });
});

describe('sheetPassages et searchSheet', () => {
  it('découpe la fiche en passages, tailles et prix compris', () => {
    const passages = sheetPassages(product('combinaison-surf-caoutchouc-naturel'));
    expect(passages).toContain('Épaisseur 4/3 : eau entre 12 et 16 °C.');
    expect(passages.some((p) => p.startsWith('Taille M, Votre taille 173 à 179 cm'))).toBe(true);
  });

  it('retrouve le passage qui répond à la question', () => {
    expect(searchSheet(product('creme-solaire-minerale-spf50'), 'ça abîme les coraux ?')[0]).toContain('coraux');
    expect(searchSheet(product('velo-gravel-grvl-af'), 'quel poids maximum ?')[0]).toMatch(/poids/i);
  });

  it('ne renvoie rien pour une question sans mot utile', () => {
    expect(searchSheet(product('chaussettes-rs-100'), 'et ça ?')).toEqual([]);
  });
});

describe('answerWithoutAi', () => {
  it('propose d’autres mots quand la fiche ne répond pas', () => {
    const answer = answerWithoutAi(product('chaussettes-rs-100'), 'livraison en Islande');
    expect(answer).toMatchObject({ source: 'fiche', excerpts: [] });
    expect(answer.answer).toContain('ne répond pas');
  });
});

describe('answerQuestion', () => {
  it('répond sans IA si la clé manque', async () => {
    setAiClient(null);
    const answer = await answerQuestion(product('chaussettes-rs-100'), 'Comment les laver ?');
    expect(answer.source).toBe('fiche');
    expect(answer.excerpts.length).toBeGreaterThan(0);
  });

  it('transmet la fiche et la question à l’IA et garde les passages trouvés', async () => {
    const generate = vi.fn(async (prompt: string) => {
      expect(prompt).toContain('Question : Elles passent en machine ?');
      expect(prompt).toContain('Laver avec un programme délicat.');
      return ' Oui, en programme délicat. ';
    });
    setAiClient({ generate });
    const answer = await answerQuestion(product('chaussettes-rs-100'), 'Elles passent en machine ?');
    expect(answer).toMatchObject({ answer: 'Oui, en programme délicat.', source: 'ia' });
  });
});
