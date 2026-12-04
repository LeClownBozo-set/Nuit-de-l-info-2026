import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import { buildSpotsOverview, clearConditionsCache, computeSurfScore, getTideStatus } from '@/lib/conditions';
import { generateMockSessions, mockConditions, MOCK_SPOTS } from '@/lib/mocks';
import { computeSpotStats } from '@/lib/stats';
import { HowItWorks } from './HowItWorks';
import { BoardLegend, SpotBoard } from './SpotBoard';
import { SpotConditionsGrid } from './SpotConditionsGrid';
import { SpotWaterSection } from './SpotWaterSection';

vi.mock('@/components/trust/TrustPanel', () => ({ TrustPanel: () => <p>Vérifier ce chiffre</p> }));

const NOW = new Date('2026-12-03T12:00:00Z');
const sessions = generateMockSessions(60, NOW);
const conditions = new Map(MOCK_SPOTS.map((spot) => [spot.id, mockConditions(spot, NOW)]));
const overviews = buildSpotsOverview(MOCK_SPOTS, sessions, conditions, NOW);

afterEach(() => vi.unstubAllGlobals());

describe('bulletin des spots', () => {
  it('a une ligne par spot avec son nom et un lien vers sa page', () => {
    const html = renderToStaticMarkup(<SpotBoard overviews={overviews} />);
    for (const spot of MOCK_SPOTS) expect(html).toContain(`/spots/${spot.id}`);
    expect(html).toContain('Eau /100');
  });

  it('masque la colonne spot sur la page d’un spot', () => {
    const html = renderToStaticMarkup(<SpotBoard overviews={overviews.slice(0, 1)} showSpot={false} />);
    expect(html).not.toContain('>Spot<');
  });

  it('explique ses couleurs et son fonctionnement', () => {
    const legend = renderToStaticMarkup(<BoardLegend />);
    for (const word of ['faible', 'favorable', 'défavorable']) expect(legend).toContain(`>${word}<`);
    const steps = renderToStaticMarkup(<HowItWorks />);
    for (const href of ['#spots', '/session/new', '/dashboard']) expect(steps).toContain(`href="${href}"`);
    expect(steps).toContain('Toute l’année');
  });
});

describe('page spot', () => {
  const spot = MOCK_SPOTS.find((s) => s.id === 'guethary-parlementia') ?? MOCK_SPOTS[0];
  const current = mockConditions(spot, NOW);

  it('affiche la nature du fond avec la marée', () => {
    const html = renderToStaticMarkup(
      <SpotConditionsGrid
        conditions={{ ...current, tide: undefined }}
        surfScore={computeSurfScore(current)}
        tideStatus={getTideStatus(undefined, NOW)}
        seabed={spot.seabed}
      />,
    );
    expect(html).toContain('Fond : <strong');
    expect(html).toContain('Roche');
    expect(html).toContain('Horaires de marée non disponibles');
  });

  it('montre le score d’eau, sa règle et le panneau de vérification', () => {
    const stats = computeSpotStats('lacanau-nord', sessions, current, NOW);
    const badge = overviews.find((o) => o.spot.id === 'lacanau-nord')?.waterBadge ?? overviews[0].waterBadge;
    const html = renderToStaticMarkup(<SpotWaterSection spotId="lacanau-nord" stats={stats} waterBadge={badge} rainMm24h={8} />);
    expect(html).toContain('Comment ce score est calculé');
    expect(html).toContain('Vérifier ce chiffre');
    expect(html).toContain('La pluie lessive les sols');
  });

  it('dit quand il n’y a pas assez de fiches pour un score', () => {
    const stats = computeSpotStats('plomeur-la-torche', [], current, NOW);
    const html = renderToStaticMarkup(
      <SpotWaterSection spotId="plomeur-la-torche" stats={stats} waterBadge={overviews[0].waterBadge} rainMm24h={null} />,
    );
    expect(html).toContain('Pas de score');
    expect(html).toContain('Non connu');
  });
});

describe('accueil', () => {
  it('rend le bulletin du jour même sans réseau (repli démo)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('hors ligne'))));
    clearConditionsCache();
    const html = renderToStaticMarkup(await HomePage());
    expect(html).toContain('Où surfer aujourd');
  });
});
