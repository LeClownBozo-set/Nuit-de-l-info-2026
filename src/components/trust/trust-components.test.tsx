import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearConditionsCache } from '@/lib/conditions';
import { addAuditDecision } from '@/lib/data';
import { AnomalySimulator } from './AnomalySimulator';
import { TrustPanel } from './TrustPanel';

vi.mock('./actions', () => ({ recordAuditDecision: vi.fn() }));

/** Rendu serveur hors ligne : Open-Meteo échoue et bascule sur le repli démo. */
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('hors ligne'))));
  clearConditionsCache();
});
afterEach(() => vi.unstubAllGlobals());

describe('panneau « Vérifier ce chiffre » (BGH)', () => {
  it('montre la règle, les fiches utilisées, les cas à rejouer et le journal des décisions', async () => {
    await addAuditDecision({
      spotId: 'lacanau-nord',
      anomaly: 'duplicate',
      sessionIds: [],
      choice: 'keep-to-verify',
      reason: 'Deux fiches du même surfeur, à confirmer avec lui',
    });
    const html = renderToStaticMarkup(await TrustPanel({ spotId: 'lacanau-nord', open: true }));
    expect(html).toContain('Vérifier ce chiffre');
    expect(html).toContain('<details class="mt-3" open="">');
    expect(html).toContain('Rejouer une anomalie');
    expect(html).toContain('Enregistrer la décision');
    expect(html).toContain('Deux fiches du même surfeur, à confirmer avec lui');
  });

  it('reste replié par défaut sur la page spot', async () => {
    const html = renderToStaticMarkup(await TrustPanel({ spotId: 'plomeur-la-torche' }));
    expect(html).toContain('<details class="mt-3">');
  });

  it('explique qu’un score devient calculable ou cesse de l’être après correction', () => {
    const base = { kind: 'duplicate' as const, title: 'Doublon', scenario: 'Une fiche envoyée deux fois.', anomalies: [] };
    const summary = (score: number | null) => ({
      score,
      penalties: [],
      usedCount: 3,
      rainUsedMm: 0,
      rainMode: 'measured' as const,
    });
    const render = (before: number | null, after: number | null) =>
      renderToStaticMarkup(
        <AnomalySimulator
          spotId="lacanau-nord"
          lastDecisions={[null]}
          simulations={[
            {
              ...base,
              before: summary(before),
              after: summary(after),
              delta: null,
            },
          ]}
        />,
      );
    expect(render(70, null)).toContain('le score n’aurait pas dû être publié');
    expect(render(null, 70)).toContain('La correction rend le score calculable');
    expect(render(null, null)).toContain('Pas assez de fiches pour noter ce spot');
  });
});
