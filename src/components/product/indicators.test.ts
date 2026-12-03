import { describe, expect, it } from 'vitest';
import { getProduct } from '@/data/products';
import { buildIndicators } from './indicators';
import { adviseThickness } from './insights';
import { PROFILES, selectProfile } from './profiles';
import { makeProduct } from './test-utils';

/** Intl met des espaces insécables : on les normalise pour comparer. */
const values = (list: { label: string; value: string }[]) =>
  list.map(({ label, value }) => `${label}: ${value.replaceAll(/\s/g, ' ')}`);

function indicatorsOf(id: string) {
  const product = getProduct(id);
  if (!product) throw new Error(id);
  return values(buildIndicators(product, selectProfile(product).profile));
}

describe('buildIndicators', () => {
  it('montre prix, note et carbone pour les chaussettes', () => {
    expect(indicatorsOf('chaussettes-rs-100')).toEqual([
      'Prix: dès 3,79 €',
      'Note: 4,76/5 · 6 927 avis',
      'Impact carbone: 1,45 kg CO₂e',
    ]);
  });

  it('montre poids et garantie pour le vélo', () => {
    expect(indicatorsOf('velo-gravel-grvl-af')).toEqual([
      'Prix: 1 149,99 €',
      'Poids: 11,3 kg',
      'Note: 4,46/5 · 137 avis',
      'Garantie: 2 ans',
    ]);
  });

  it('montre la formule et l’indice pour la crème solaire', () => {
    expect(indicatorsOf('creme-solaire-minerale-spf50')).toEqual([
      'Formule: Sans oxybenzone ni octinoxate',
      'Protection: SPF 50',
      'Prix: dès 12,99 €',
    ]);
  });

  it('remplace la liste des épaisseurs par l’épaisseur conseillée quand on connaît l’eau du spot', () => {
    const combi = getProduct('combinaison-surf-caoutchouc-naturel');
    if (!combi?.wetsuit) throw new Error('combinaison absente');
    expect(values(buildIndicators(combi, PROFILES.thermique))[0]).toBe('Épaisseur: 5/4 · 4/3 · 3/2 mm');
    const advice = adviseThickness(combi.wetsuit, 14);
    expect(values(buildIndicators(combi, PROFILES.thermique, { thickness: advice }))[0]).toBe(
      'Épaisseur: 4/3 mm conseillée',
    );
  });

  it('omet les indicateurs sans donnée et signale un article épuisé', () => {
    const soldOut = makeProduct({ variants: [{ id: 'v', label: 'v', sizes: [{ label: 'U', price: 5, available: false }] }] });
    expect(values(buildIndicators(soldOut, PROFILES.expert))).toEqual(['Prix: Indisponible']);
    expect(values(buildIndicators(soldOut, PROFILES.milieu))).toEqual(['Prix: Indisponible']);
    expect(values(buildIndicators(soldOut, PROFILES.thermique))).toEqual(['Prix: Indisponible']);
  });

  it('affiche le niveau quand le profil le demande', () => {
    const product = makeProduct({ levels: ['débutant', 'tous niveaux'] });
    const profile = { ...PROFILES.express, indicators: ['levels' as const] };
    expect(values(buildIndicators(product, profile))).toEqual(['Niveau: débutant, tous niveaux']);
  });
});
