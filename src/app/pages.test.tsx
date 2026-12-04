import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearConditionsCache } from '@/lib/conditions';
import CollectionPage from './collection/page';
import DashboardPage from './dashboard/page';
import SpotQualityPage from './dashboard/qualite/[spotId]/page';
import ProductRoute from './equipement/[id]/page';
import SpotPage from './spots/[id]/page';

/*
 * Rendu serveur des pages principales, sans réseau : Open-Meteo échoue et bascule sur le repli démo.
 * Les composants serveur asynchrones imbriqués (TrustPanel, SpotOdds) ont leurs propres tests.
 */
vi.mock('@/components/trust/TrustPanel', () => ({ TrustPanel: () => <p>Vérifier ce chiffre</p> }));
vi.mock('@/components/casino/SpotOdds', () => ({ SpotOdds: () => <p>Cotes du spot</p> }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const props = <P extends object, S extends object>(params: P, searchParams: S) => ({
  params: Promise.resolve(params),
  searchParams: Promise.resolve(searchParams),
});

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('hors ligne'))));
  clearConditionsCache();
});
afterEach(() => vi.unstubAllGlobals());

describe('pages', () => {
  it('tableau de bord : chiffres clés, classement de la qualité d’eau et exports filtrés', async () => {
    const html = renderToStaticMarkup(await DashboardPage(props({}, { city: 'Lacanau' })));
    expect(html).toContain('Données pour Surfrider');
    expect(html).toContain('/dashboard/qualite/lacanau-nord');
    expect(html).toContain('/api/export?format=csv&amp;city=Lacanau');
  });

  it('page spot : conditions, fond marin, qualité d’eau vérifiable et lien vers la fiche', async () => {
    const html = renderToStaticMarkup(await SpotPage(props({ id: 'guethary-parlementia' }, {})));
    expect(html).toContain('Parlementia');
    expect(html).toContain('Fond : <strong');
    expect(html).toContain('Vérifier ce chiffre');
    expect(html).toContain('/session/new?spot=guethary-parlementia');
  });

  it('page de preuve du tableau de bord : relie le score au spot et à ses conditions', async () => {
    const html = renderToStaticMarkup(await SpotQualityPage(props({ spotId: 'lacanau-nord' }, {})));
    expect(html).toContain('preuve du score');
    expect(html).toContain('Vérifier ce chiffre');
    expect(html).toContain('href="/spots/lacanau-nord"');
  });

  it('collection : jetons et cartes sans argent réel, cotes du spot choisi', async () => {
    const html = renderToStaticMarkup(await CollectionPage(props({}, { spot: 'lacanau-nord' })));
    expect(html).toContain('Aucun argent réel');
    expect(html).toContain('Cotes du spot');
    expect(html).toMatch(/aria-current="page"|bg-\[var\(--sea\)\][^>]*>Plage Nord</);
  });

  it('page spot inconnue : 404', async () => {
    await expect(SpotPage(props({ id: 'nulle-part' }, {}))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each(['chaussettes-rs-100', 'velo-gravel-grvl-af'])(
    'fiche caméléon %s : réglages de confort de lecture proposés',
    async (id) => {
      const html = renderToStaticMarkup(await ProductRoute(props({ id }, {})));
      expect(html).toContain('Lecture simplifiée');
      expect(html).toContain('Contraste élevé');
    },
  );
});
