'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { dealCroupierHandAction } from '@/lib/casino/actions';
import { placeSpotBet, resolveSpotBet, type ResolveBetResult } from '@/lib/casino/bets';
import type { CroupierDeal } from '@/lib/casino/croupier';
import type { OddsEstimate } from '@/lib/casino/odds';
import { playCasinoSound } from '@/lib/casino/sound';
import { getOrCreateWallet, type BetChoice, type SpotBet } from '@/lib/casino/storage';
import { notifyCasinoChange, setActiveWaterman, useCasinoState } from '@/lib/casino/useCasinoStore';
import type { SurfSession } from '@/lib/types';
import { SoundToggle } from './SoundToggle';

interface SpotOddsClientProps {
  initialDeal: CroupierDeal;
  latestSpotSession: SurfSession | null;
}

function findMatchedSession(
  latestSpotSession: SurfSession | null,
  activeWaterman: string,
): SurfSession | undefined {
  if (!latestSpotSession) return undefined;
  const sameWaterman =
    latestSpotSession.waterman.trim().toLowerCase() === activeWaterman.trim().toLowerCase();
  return sameWaterman ? latestSpotSession : undefined;
}

function findActiveSpotBet(
  bets: readonly SpotBet[],
  spotId: string,
  selectedBetId: string | null,
): SpotBet | null {
  if (selectedBetId) {
    const picked = bets.find((b) => b.id === selectedBetId);
    if (picked) return picked;
  }
  return bets.find((b) => b.spotId === spotId && !b.resolvedAt) ?? null;
}

function OddsCard({
  title,
  estimate,
  accentClass,
}: Readonly<{ title: string; estimate: OddsEstimate; accentClass: string }>) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--mute)]">{title}</h3>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${accentClass}`}>
          Cote {estimate.decimalOdds.toFixed(2)} ({estimate.fractionalOdds})
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-extrabold">{estimate.percent} %</p>
      <p className="mt-1 text-sm font-semibold">{estimate.ratingLabel}</p>
      <ul className="mt-2 space-y-1 text-xs text-[var(--mute)]">
        {estimate.factors.map((factor) => (
          <li key={factor}>• {factor}</li>
        ))}
      </ul>
    </div>
  );
}

function CroupierBoxHeader({
  usedAi,
  isPending,
  onNewDeal,
}: Readonly<{ usedAi: boolean; isPending: boolean; onNewDeal: () => void }>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="text-lg">
          🎩
        </span>
        <h3 className="text-base font-extrabold">Le Croupier IA</h3>
        <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-xs text-[var(--mute)]">
          {usedAi ? 'Gemini IA' : 'Croupier local'}
        </span>
      </div>
      <button
        type="button"
        onClick={onNewDeal}
        disabled={isPending}
        className="min-h-11 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold hover:border-[var(--sea)] disabled:opacity-60"
      >
        {isPending ? 'Distribution…' : 'Nouvelle donne'}
      </button>
    </div>
  );
}

function BetControls({ spotId, onBet }: Readonly<{ spotId: string; onBet: (choice: BetChoice) => void }>) {
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => onBet('follow')}
        className="min-h-11 flex-1 rounded-lg bg-[var(--sea)] px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 sm:flex-initial"
      >
        Je suis la mise
      </button>
      <button
        type="button"
        onClick={() => onBet('fold')}
        className="min-h-11 flex-1 rounded-lg border border-[var(--line)] bg-[var(--background)] px-4 py-2.5 text-sm font-bold transition hover:border-[var(--coral)] sm:flex-initial"
      >
        Je me couche
      </button>
      <Link
        href={`/session/new?spot=${encodeURIComponent(spotId)}`}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--coral)] px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
      >
        Faites vos jeux (débriefer)
      </Link>
    </div>
  );
}

function PendingBetPanel({
  activeBet,
  goodWavesFelt,
  symptomsReported,
  onChangeWaves,
  onChangeSymptoms,
  onReveal,
}: Readonly<{
  activeBet: SpotBet;
  goodWavesFelt: boolean;
  symptomsReported: boolean;
  onChangeWaves: (checked: boolean) => void;
  onChangeSymptoms: (checked: boolean) => void;
  onReveal: () => void;
}>) {
  const choiceLabel = activeBet.choice === 'follow' ? '« Je suis »' : '« Je me couche »';
  return (
    <div className="mt-4 space-y-3 rounded-lg border border-[var(--line)] bg-[var(--foam)] p-3">
      <p className="text-sm font-semibold">
        Mise enregistrée : <span className="text-[var(--sea)]">{choiceLabel}</span> sur {activeBet.spotName}.
      </p>

      <div className="flex flex-wrap gap-4 text-xs">
        <label className="inline-flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={goodWavesFelt}
            onChange={(e) => onChangeWaves(e.target.checked)}
          />
          <span>Ressenti : bonnes vagues au pic</span>
        </label>
        <label className="inline-flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={symptomsReported}
            onChange={(e) => onChangeSymptoms(e.target.checked)}
          />
          <span>Symptôme ressenti après la session</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onReveal}
          className="min-h-11 rounded-lg bg-[var(--sea)] px-4 py-2 text-sm font-bold text-white hover:opacity-90"
        >
          Révéler le verdict du croupier (débrief)
        </button>
        <Link
          href={`/session/new?spot=${encodeURIComponent(activeBet.spotId)}`}
          className="inline-flex min-h-11 items-center rounded-lg bg-[var(--coral)] px-4 py-2 text-sm font-bold text-white hover:opacity-90"
        >
          Faites vos jeux · Fiche Surfrider
        </Link>
      </div>
    </div>
  );
}

function ResolvedBetPanel({
  result,
  bet,
  spotId,
}: Readonly<{ result: ResolveBetResult; bet: SpotBet; spotId: string }>) {
  const badgeClass = bet.isBluff ? 'bg-[var(--coral)] text-white' : 'bg-[var(--ok)] text-white';
  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-4 space-y-2 rounded-lg border border-[var(--line)] bg-[var(--foam)] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${badgeClass}`}>
          {bet.isBluff ? 'Bluff révélé !' : 'Croupier honnête'}
        </span>
        {result.bonusTokens > 0 && (
          <span className="text-sm font-bold text-[var(--ok)]">
            +{result.bonusTokens} jetons gagnés
          </span>
        )}
      </div>
      <p className="text-sm font-medium">{result.criticalReadLesson}</p>
      <p className="text-xs text-[var(--mute)]">{result.summary}</p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          href={`/session/new?spot=${encodeURIComponent(spotId)}`}
          className="inline-flex min-h-11 items-center rounded-lg bg-[var(--coral)] px-4 py-2 text-sm font-bold text-white hover:opacity-90"
        >
          Faites vos jeux · Envoyer ma fiche (+jetons)
        </Link>
        <Link
          href="/collection"
          className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] bg-[var(--background)] px-4 py-2 text-sm font-semibold hover:border-[var(--sea)]"
        >
          Dépenser mes jetons en cartes →
        </Link>
      </div>
    </div>
  );
}

export function SpotOddsClient({ initialDeal, latestSpotSession }: Readonly<SpotOddsClientProps>) {
  const casinoState = useCasinoState();
  const activeWaterman = casinoState.activeWaterman;
  const { wallet } = getOrCreateWallet(casinoState, activeWaterman);

  const [deal, setDeal] = useState<CroupierDeal>(initialDeal);
  const [selectedBetId, setSelectedBetId] = useState<string | null>(null);
  const [resolvedResult, setResolvedResult] = useState<ResolveBetResult | null>(null);
  const [goodWavesFelt, setGoodWavesFelt] = useState(true);
  const [symptomsReported, setSymptomsReported] = useState(false);
  const [isPending, startTransition] = useTransition();

  const activeBet = findActiveSpotBet(wallet.bets, deal.spotId, selectedBetId);
  const healthBadgeClass =
    deal.odds.healthRisk.probability >= 0.45 ? 'bg-[var(--coral)] text-white' : 'bg-[var(--ok)] text-white';

  function handleBet(choice: BetChoice) {
    const { bet } = placeSpotBet(deal, activeWaterman, choice);
    notifyCasinoChange();
    setSelectedBetId(bet.id);
    setResolvedResult(null);
    playCasinoSound('chips');
  }

  function handleRevealDebrief() {
    if (!activeBet) return;
    const result = resolveSpotBet(activeBet.id, activeWaterman, {
      goodWavesFelt,
      symptomsReported,
      session: findMatchedSession(latestSpotSession, activeWaterman),
    });
    notifyCasinoChange();
    setResolvedResult(result);
    if (result.bet) {
      setSelectedBetId(result.bet.id);
    }
    playCasinoSound(result.bonusTokens >= 10 ? 'jackpot' : 'chips');
  }

  function handleNewDeal() {
    startTransition(async () => {
      const fresh = await dealCroupierHandAction(deal.spotId);
      if (!fresh) return;
      setDeal(fresh);
      setSelectedBetId(null);
      setResolvedResult(null);
      playCasinoSound('card-flip');
    });
  }

  return (
    <section
      aria-labelledby={`spot-odds-heading-${deal.spotId}`}
      className="rounded-2xl border border-[var(--line)] bg-[var(--foam)] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--sea)]">
            All in sur l’UX · Cotes du spot
          </p>
          <h2 id={`spot-odds-heading-${deal.spotId}`} className="mt-1 text-2xl font-extrabold">
            La table du croupier — {deal.spotName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/collection"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-sm font-semibold hover:border-[var(--sea)]"
          >
            <span aria-hidden="true">🪙</span>
            <span>{wallet.tokens} jetons</span>
          </Link>
          <SoundToggle />
        </div>
      </div>

      <p className="mt-2 text-sm text-[var(--mute)]">{deal.odds.tableVerdict}</p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <OddsCard title="P(bonnes vagues)" estimate={deal.odds.goodWaves} accentClass="bg-[var(--sea)] text-white" />
        <OddsCard title="P(risque sanitaire)" estimate={deal.odds.healthRisk} accentClass={healthBadgeClass} />
      </div>

      <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
        <CroupierBoxHeader usedAi={deal.usedAi} isPending={isPending} onNewDeal={handleNewDeal} />

        <blockquote className="mt-3 border-l-4 border-[var(--sea)] pl-3 text-sm leading-relaxed">
          « {deal.message} »
        </blockquote>
        <p className="mt-2 text-xs text-[var(--mute)]">
          Attention : le croupier bluffe 1 fois sur 4 en exagérant les conditions. À vous de juger !
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-[var(--mute)]">
            <span>Waterman :</span>
            <input
              type="text"
              value={activeWaterman}
              onChange={(e) => setActiveWaterman(e.target.value)}
              maxLength={40}
              className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-1.5 text-sm text-[var(--foreground)]"
            />
          </label>
        </div>

        {!activeBet && <BetControls spotId={deal.spotId} onBet={handleBet} />}

        {activeBet && !resolvedResult && (
          <PendingBetPanel
            activeBet={activeBet}
            goodWavesFelt={goodWavesFelt}
            symptomsReported={symptomsReported}
            onChangeWaves={setGoodWavesFelt}
            onChangeSymptoms={setSymptomsReported}
            onReveal={handleRevealDebrief}
          />
        )}

        {resolvedResult?.bet && (
          <ResolvedBetPanel result={resolvedResult} bet={resolvedResult.bet} spotId={deal.spotId} />
        )}
      </div>
    </section>
  );
}
