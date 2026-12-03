import { describe, expect, it } from 'vitest';
import { getProduct } from '@/data/products';
import { isTechnical, PROFILES, priceRange, sectionTitle, selectProfile } from './profiles';
import { makeProduct } from './test-utils';

const profileOf = (id: string) => {
  const product = getProduct(id);
  if (!product) throw new Error(`produit absent : ${id}`);
  return selectProfile(product).profile.id;
};

describe('selectProfile sur le catalogue', () => {
  it('donne un profil différent à chacun des quatre articles', () => {
    expect(profileOf('chaussettes-rs-100')).toBe('express');
    expect(profileOf('velo-gravel-grvl-af')).toBe('expert');
    expect(profileOf('combinaison-surf-caoutchouc-naturel')).toBe('thermique');
    expect(profileOf('creme-solaire-minerale-spf50')).toBe('milieu');
  });
});

describe('selectProfile sur un nouvel article', () => {
  it('reconnaît une crème solaire ou une combinaison à sa nature', () => {
    expect(selectProfile(makeProduct({ nature: 'stick solaire visage' })).profile.id).toBe('milieu');
    expect(selectProfile(makeProduct({ nature: 'combinaison shorty' })).profile.id).toBe('thermique');
  });

  it('passe en fiche technique au-delà de 300 € ou pour un niveau confirmé', () => {
    const board = makeProduct({
      nature: 'planche de surf',
      variants: [{ id: 'b', label: 'Planche', sizes: [{ label: "6'2", price: 549, available: true }] }],
    });
    expect(selectProfile(board).profile.id).toBe('expert');
    expect(selectProfile(makeProduct({ levels: ['confirmé'] })).profile.id).toBe('expert');
  });

  it('retombe sur la fiche express et explique pourquoi', () => {
    const { profile, reason } = selectProfile(makeProduct({ nature: 'leash' }));
    expect(profile.id).toBe('express');
    expect(reason).toMatch(/simple/);
  });

  it('applique la première règle qui correspond', () => {
    const both = makeProduct({ nature: 'crème solaire', levels: ['confirmé'] });
    expect(selectProfile(both).profile.id).toBe('milieu');
  });
});

describe('priceRange et isTechnical', () => {
  it('ne compte que les tailles disponibles', () => {
    const product = makeProduct({
      variants: [
        {
          id: 'v',
          label: 'v',
          sizes: [
            { label: 'S', price: 3, available: false },
            { label: 'M', price: 4, available: true },
            { label: 'L', price: 5, available: true },
          ],
        },
      ],
    });
    expect(priceRange(product)).toEqual({ min: 4, max: 5 });
  });

  it('renvoie null quand tout est épuisé', () => {
    const soldOut = makeProduct({ variants: [{ id: 'v', label: 'v', sizes: [{ label: 'U', price: 9, available: false }] }] });
    expect(priceRange(soldOut)).toBeNull();
    expect(isTechnical(soldOut)).toBe(false);
  });

  it('considère technique un article très détaillé', () => {
    const features = Array.from({ length: 8 }, (_, i) => ({ label: `f${i}`, text: '' }));
    expect(isTechnical(makeProduct({ features }))).toBe(true);
  });
});

describe('profils', () => {
  it('ouvrent chacun sur une section qui existe dans leur mise en page', () => {
    for (const profile of Object.values(PROFILES)) {
      expect(profile.sections).toContain(profile.primaryAction.section);
    }
  });

  it('changent le titre des sections selon le ton', () => {
    expect(sectionTitle(PROFILES.expert, 'size-guide')).toBe('Géométrie et comparateur de tailles');
    expect(sectionTitle(PROFILES.express, 'size-guide')).toBe('Quelle taille prendre ?');
    expect(sectionTitle(PROFILES.milieu, 'reviews')).toBe('Avis');
  });
});
