import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HistoryPage from '@/app/session/history/page';
import NewSessionPage from '@/app/session/new/page';
import { awardTokens } from '@/lib/casino/tokens';
import { MOCK_SPOTS } from '@/lib/mocks/spots';
import type { SurfSession } from '@/lib/types';
import { createInitialDraft } from '@/lib/validation/draft';
import { OfflineQueueBanner } from './OfflineQueueBanner';
import { SessionHistoryCard } from './SessionHistoryCard';
import { SessionHistoryClient } from './SessionHistoryClient';
import { SessionRecap } from './SessionRecap';
import { SessionStepBasics } from './SessionStepBasics';
import { SessionStepCrowd } from './SessionStepCrowd';
import { SessionStepEnvironment } from './SessionStepEnvironment';
import { SessionStepProducts } from './SessionStepProducts';
import { SessionWizard } from './SessionWizard';

const noop = () => {};

const sampleSession: SurfSession = {
  id: 's-ui-1',
  spotId: 'hossegor-la-graviere',
  waterman: 'Maïa',
  practice: 'surf',
  date: '2026-12-03',
  startTime: '10:00',
  endTime: '11:30',
  durationMin: 90,
  crowd: { bathers: 12, practitioners: 18, fishingBoats: 2, leisureBoats: 1, sailBoats: 0 },
  products: ['creme-solaire', 'creme-hydratante'],
  waste: [{ type: 'plastique', count: 3 }],
  symptoms: ['irritation'],
  notes: 'Houle propre.',
  source: 'form',
  createdAt: '2026-12-03T11:35:00.000Z',
};

describe('composants du formulaire post-session', () => {
  it('rend l’étape 1 (spot, pratique, durées rapides et vrais labels)', () => {
    const draft = createInitialDraft({
      spots: MOCK_SPOTS,
      querySpotId: 'hossegor-la-graviere',
      now: new Date(2026, 11, 3, 14, 0),
    });
    const html = renderToStaticMarkup(
      <SessionStepBasics draft={draft} spots={MOCK_SPOTS} onPatch={noop} />,
    );
    expect(html).toContain('La Gravière · Hossegor');
    expect(html).toContain('30 min');
    expect(html).toContain('1 h 30');
    expect(html).toContain('Fin = maintenant');
    expect(html).toContain('for="session-spot"');
    expect(html).toContain('for="session-waterman"');
  });

  it('rend l’étape 2 (compteurs − / + et fourchettes 0, 1–5, 5–20, 20+)', () => {
    const html = renderToStaticMarkup(
      <SessionStepCrowd crowd={sampleSession.crowd} onChange={noop} />,
    );
    expect(html).toContain('Baigneurs');
    expect(html).toContain('Pratiquants nautiques');
    expect(html).toContain('Bateaux de pêche');
    expect(html).toContain('Bateaux de loisir');
    expect(html).toContain('Bateaux à voile');
    expect(html).toContain('1–5');
    expect(html).toContain('5–20');
    expect(html).toContain('20+');
    expect(html).toContain('aria-label="Retirer un baigneur"');
  });

  it('rend l’étape 3 (puces produits avec icônes)', () => {
    const html = renderToStaticMarkup(
      <SessionStepProducts products={['creme-solaire']} onChange={noop} />,
    );
    expect(html).toContain('Crème solaire');
    expect(html).toContain('Parfum / déodorant');
    expect(html).toContain('Engrais / pesticides');
    expect(html).toContain('Aucun de ces produits aujourd’hui');
  });

  it('rend l’étape 4 (déchets avec compteurs, symptômes et compteur de notes)', () => {
    const html = renderToStaticMarkup(
      <SessionStepEnvironment
        waste={[{ type: 'plastique', count: 3 }]}
        symptoms={['otite']}
        notes="Eau fraîche"
        onWasteChange={noop}
        onSymptomsChange={noop}
        onNotesChange={noop}
      />,
    );
    expect(html).toContain('Plastique');
    expect(html).toContain('Mégots');
    expect(html).toContain('Otite');
    expect(html).toContain('Gastro-entérite');
    expect(html).toContain('11 / 500');
  });

  it('rend la bannière hors-ligne selon l’état réseau et la file d’attente', () => {
    const emptyHtml = renderToStaticMarkup(
      <OfflineQueueBanner
        isOnline={true}
        pendingCount={0}
        syncing={false}
        syncMessage={null}
        onSyncNow={noop}
      />,
    );
    expect(emptyHtml).toBe('');

    const offlineHtml = renderToStaticMarkup(
      <OfflineQueueBanner
        isOnline={false}
        pendingCount={2}
        syncing={false}
        syncMessage="Synchronisé"
        onSyncNow={noop}
      />,
    );
    expect(offlineHtml).toContain('Mode hors-ligne');
    expect(offlineHtml).toContain('2 fiches en attente');
  });
});

describe('récapitulatif post-envoi, historique et pages serveur', () => {
  it('rend le récapitulatif avec exposition mensuelle et jetons awardTokens', () => {
    const tokenAward = awardTokens(sampleSession, { persist: false });
    const html = renderToStaticMarkup(
      <SessionRecap
        result={{
          session: sampleSession,
          monthlyExposureMin: 210,
          monthlySessionsCount: 3,
          tokenAward,
        }}
        spot={MOCK_SPOTS[2]}
        onNewSession={noop}
      />,
    );
    expect(html).toContain('Merci Maïa');
    expect(html).toContain('3 h 30');
    expect(html).toContain(`+${tokenAward.tokens} jetons`);
    expect(html).toContain('/collection');
    expect(html).toContain('/session/history');
  });

  it('rend une carte d’historique complète avec badge hors saison', () => {
    const html = renderToStaticMarkup(
      <SessionHistoryCard session={sampleSession} spot={MOCK_SPOTS[2]} />,
    );
    expect(html).toContain('La Gravière · Hossegor');
    expect(html).toContain('Hors saison');
    expect(html).toContain('1 h 30');
    expect(html).toContain('Plastique ×3');
    expect(html).toContain('Irritation cutanée');
  });

  it('rend SessionWizard, SessionHistoryClient et les pages serveur /session/*', async () => {
    const wizardHtml = renderToStaticMarkup(
      <SessionWizard
        spots={MOCK_SPOTS}
        initialSpotId="hossegor-la-graviere"
        serverNowIso="2026-12-03T12:00:00.000Z"
      />,
    );
    expect(wizardHtml).toContain('Débrief en 30 secondes');
    expect(wizardHtml).toContain('1. Session');

    const historyHtml = renderToStaticMarkup(<SessionHistoryClient spots={MOCK_SPOTS} />);
    expect(historyHtml).toContain('Mes sessions');
    expect(historyHtml).toContain('Maïa');

    const newPageEl = await NewSessionPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve({ spot: 'hossegor-la-graviere' }),
    });
    expect(renderToStaticMarkup(newPageEl)).toContain('Débrief en 30 secondes');

    const historyPageEl = await HistoryPage();
    expect(renderToStaticMarkup(historyPageEl)).toContain('Mes sessions');
  });
});
