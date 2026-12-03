import { describe, expect, it } from 'vitest';
import { getProduct, PRODUCTS } from './index';

describe('catalogue Équipement', () => {
  it('contient les deux produits Decathlon et les deux fiches Surfrider, avec des id uniques', () => {
    expect(PRODUCTS.map((p) => p.id)).toEqual([
      'chaussettes-rs-100',
      'velo-gravel-grvl-af',
      'combinaison-surf-caoutchouc-naturel',
      'creme-solaire-minerale-spf50',
    ]);
  });

  it('charge les vraies données Decathlon', () => {
    const velo = getProduct('velo-gravel-grvl-af');
    expect(velo?.brand).toBe('VAN RYSEL');
    expect(velo?.warnings).toEqual(['Ne pas dépasser le poids maximal cycliste + équipement de 110 Kg']);
    expect(getProduct('chaussettes-rs-100')?.variants).toHaveLength(4);
  });

  it('donne à chaque fiche une version simplifiée, des avis et au moins une taille', () => {
    for (const product of PRODUCTS) {
      expect(product.easyRead.length, product.id).toBeGreaterThan(2);
      expect(product.reviews.length, product.id).toBeGreaterThan(2);
      expect(product.variants.flatMap((v) => v.sizes).length, product.id).toBeGreaterThan(0);
    }
  });

  it('relie chaque épaisseur de combinaison à une variante existante', () => {
    const combi = getProduct('combinaison-surf-caoutchouc-naturel');
    const variantIds = combi?.variants.map((v) => v.id);
    for (const thickness of combi?.wetsuit?.thicknesses ?? []) {
      expect(variantIds).toContain(thickness.variantId);
    }
  });

  it('renvoie undefined pour un id inconnu', () => {
    expect(getProduct('planche-inconnue')).toBeUndefined();
  });
});
