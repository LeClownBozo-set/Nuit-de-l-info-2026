import { describe, expect, it } from 'vitest';
import type { Product, SurfSession } from '@/lib/types';
import { adviseThickness, productShare } from './insights';
import type { WetsuitSpec } from './types';

const SPEC: WetsuitSpec = {
  material: 'caoutchouc naturel',
  thicknesses: [
    { label: '4/3', minSeaTempC: 12, maxSeaTempC: 16, variantId: 'b' },
    { label: '5/4', minSeaTempC: 8, maxSeaTempC: 12, variantId: 'a' },
    { label: '3/2', minSeaTempC: 16, maxSeaTempC: 20, variantId: 'c' },
  ],
};

describe('adviseThickness', () => {
  it('choisit l’épaisseur de la plage de température', () => {
    expect(adviseThickness(SPEC, 13.4)).toMatchObject({
      thickness: { label: '4/3' },
      message: 'Eau à 13,4 °C : la 4/3 est la plus adaptée.',
    });
    expect(adviseThickness(SPEC, 16).thickness?.label).toBe('3/2');
    expect(adviseThickness(SPEC, 8).thickness?.label).toBe('5/4');
  });

  it('ajoute les accessoires sous la plage la plus froide', () => {
    const advice = adviseThickness(SPEC, 6);
    expect(advice.thickness?.label).toBe('5/4');
    expect(advice.message).toContain('chaussons, gants et cagoule');
  });

  it('déconseille l’intégrale en eau chaude', () => {
    const advice = adviseThickness(SPEC, 22);
    expect(advice.thickness).toBeNull();
    expect(advice.message).toContain('lycra');
  });

  it('reste neutre sans épaisseur connue', () => {
    expect(adviseThickness({ material: 'x', thicknesses: [] }, 15)).toEqual({
      seaTempC: 15,
      thickness: null,
      message: 'Eau à 15 °C.',
    });
  });
});

describe('productShare', () => {
  const session = (products: Product[]) => ({ products }) as SurfSession;

  it('calcule la part des fiches qui déclarent le produit', () => {
    const sessions = [session(['creme-solaire']), session(['creme-solaire', 'essence']), session([])];
    expect(productShare(sessions, 'creme-solaire')).toEqual({ count: 2, total: 3, percent: 67 });
  });

  it('renvoie null sans fiche', () => {
    expect(productShare([], 'creme-solaire')).toBeNull();
  });
});
