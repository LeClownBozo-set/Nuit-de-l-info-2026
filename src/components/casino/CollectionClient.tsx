'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  BOOSTER_COST,
  CASINO_CARDS,
  CATEGORY_JACKPOT_BONUS,
  CATEGORY_LABELS,
  DUPLICATE_RECYCLE_TOKENS,
  FULL_ALBUM_JACKPOT_BONUS,
  getCollectionProgress,
  openBoosterPack,
  RARITY_LABELS,
  RARITY_PROBABILITIES,
  recycleDuplicateCards,
  type CardCategory,
  type CardRarity,
  type CasinoCard,
} from '@/lib/casino/cards';
import { playCasinoSound } from '@/lib/casino/sound';
import { getOrCreateWallet } from '@/lib/casino/storage';
import { MAX_DAILY_TOKENS } from '@/lib/casino/tokens';
import { notifyCasinoChange, setActiveWaterman, useCasinoState } from '@/lib/casino/useCasinoStore';
import type { Spot } from '@/lib/types';
import { CardItem } from './CardItem';
import { SoundToggle } from './SoundToggle';
import { SpotRoulette } from './SpotRoulette';

interface CollectionClientProps {
  spots: readonly Spot[];
  todayKey: string;
}

interface DrawnBoosterSlot {
  slotKey: string;
  card: CasinoCard;
  isNew: boolean;
  revealed: boolean;
}

const CATEGORIES: readonly CardCategory[] = ['spot', 'espece', 'pollution'];
const RARITIES: readonly CardRarity[] = ['commune', 'rare', 'legendaire'];

export function CollectionClient({ spots, todayKey }: Readonly<CollectionClientProps>) {
  const casinoState = useCasinoState();
  const activeWaterman = casinoState.activeWaterman;
  const { wallet } = getOrCreateWallet(casinoState, activeWaterman);
  const progress = getCollectionProgress(wallet.collection);

  const earnedToday = wallet.dailyEarned[todayKey] ?? 0;

  const [categoryFilter, setCategoryFilter] = useState<'all' | CardCategory>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | CardRarity>('all');
  const [boosterSlots, setBoosterSlots] = useState<DrawnBoosterSlot[]>([]);
  const [flippedAlbumCards, setFlippedAlbumCards] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [jackpotNotice, setJackpotNotice] = useState<string | null>(null);

  function handleDrawBooster() {
    const res = openBoosterPack(activeWaterman);
    notifyCasinoChange();

    if (!res.ok) {
      setStatusMessage(res.error ?? 'Solde insuffisant.');
      return;
    }

    const newSet = new Set(res.newCardIds);
    const stamp = Date.now().toString(36);
    setBoosterSlots(
      res.cards.map((card, index) => ({
        slotKey: `${stamp}-${index}-${card.id}`,
        card,
        isNew: newSet.has(card.id),
        revealed: false,
      })),
    );
    setStatusMessage(
      `Booster tiré pour -${BOOSTER_COST} jetons ! Cliquez sur chaque carte pour la retourner.`,
    );

    if (res.jackpotTokensAwarded > 0) {
      setJackpotNotice(
        `JACKPOT ! Collection complétée : +${res.jackpotTokensAwarded} jetons bonus crédités !`,
      );
      playCasinoSound('jackpot');
    } else {
      setJackpotNotice(null);
      playCasinoSound('chips');
    }
  }

  function handleRevealSlot(slotKey: string) {
    setBoosterSlots((prev) =>
      prev.map((slot) => (slot.slotKey === slotKey ? { ...slot, revealed: !slot.revealed } : slot)),
    );
  }

  function handleRevealAll() {
    playCasinoSound('card-flip');
    setBoosterSlots((prev) => prev.map((slot) => ({ ...slot, revealed: true })));
  }

  function handleRecycleDuplicates() {
    const res = recycleDuplicateCards(activeWaterman);
    notifyCasinoChange();
    if (res.recycledCount > 0) {
      playCasinoSound('chips');
      setStatusMessage(
        `${res.recycledCount} doublon(s) recyclé(s) pour +${res.tokensGained} jetons !`,
      );
    }
  }

  function toggleAlbumCard(cardId: string) {
    setFlippedAlbumCards((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  }

  const filteredCards = CASINO_CARDS.filter((card) => {
    if (categoryFilter !== 'all' && card.category !== categoryFilter) return false;
    if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* En-tête & Portefeuille */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--foam)] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--sea)]">
              Défi CGI « All in sur l’UX » · Sans argent réel
            </p>
            <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">
              Collection, jetons &amp; roulette
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--mute)]">
              Votre session est une mise, et vos données font gagner la maison Surfrider. Gagnez des
              jetons en débrieffant vos sessions hors saison et collectionnez les 18 cartes sourcées.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SoundToggle />
            <Link
              href="/session/new"
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--coral)] px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
            >
              Faites vos jeux · Débriefer
            </Link>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
            <label className="block text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
              Pseudo de waterman
              <input
                type="text"
                value={activeWaterman}
                onChange={(e) => setActiveWaterman(e.target.value)}
                maxLength={40}
                className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-sm font-semibold text-[var(--foreground)]"
              />
            </label>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
              Solde disponible
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold text-[var(--sea)]">
              🪙 {wallet.tokens} jetons
            </p>
            <p className="mt-1 text-xs text-[var(--mute)]">
              Plafond du jour : {earnedToday} / {MAX_DAILY_TOKENS} jetons
            </p>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
              Album complété
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold">
              {progress.uniqueOwned} / {progress.totalCards}
            </p>
            <p className="mt-1 text-xs text-[var(--mute)]">
              Jackpot : +{CATEGORY_JACKPOT_BONUS} / thème · +{FULL_ALBUM_JACKPOT_BONUS} album entier
            </p>
          </div>
        </div>
      </section>

      {/* Bannière Jackpot */}
      {(jackpotNotice || progress.completedCategories.length > 0 || progress.isFullAlbumComplete) && (
        <section
          role="status"
          aria-live="polite"
          className="rounded-2xl border-2 border-[#c27d00] bg-[var(--background)] p-4 shadow-sm sm:p-5"
        >
          <p className="font-display text-xl font-extrabold text-[#b26a00] dark:text-[#f0a63a]">
            🎰 JACKPOT SURFRIDER !
          </p>
          <p className="mt-1 text-sm">
            {jackpotNotice ??
              (progress.isFullAlbumComplete
                ? 'Album complet 18/18 ! La maison Surfrider vous félicite pour votre engagement.'
                : `Collection(s) complétée(s) : ${progress.completedCategories.map((c) => CATEGORY_LABELS[c]).join(', ')}.`)}
          </p>
        </section>
      )}

      {/* Distributeur de Boosters + Probabilités affichées */}
      <section
        aria-labelledby="booster-heading"
        className="rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="booster-heading" className="text-2xl font-extrabold">
              Tirage de booster (3 cartes)
            </h2>
            <p className="mt-1 text-sm text-[var(--mute)]">
              Probabilités affichées en toute transparence avant chaque tirage :
            </p>
            <ul className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
              <li className="rounded-full border border-[var(--line)] bg-[var(--foam)] px-3 py-1">
                {`Commune : ${Math.round(RARITY_PROBABILITIES.commune * 100)} %`}
              </li>
              <li className="rounded-full bg-[var(--sea)] px-3 py-1 text-white">
                {`Rare : ${Math.round(RARITY_PROBABILITIES.rare * 100)} %`}
              </li>
              <li className="rounded-full bg-[#b26a00] px-3 py-1 text-white">
                {`Légendaire : ${Math.round(RARITY_PROBABILITIES.legendaire * 100)} %`}
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDrawBooster}
              disabled={wallet.tokens < BOOSTER_COST}
              className="min-h-11 rounded-lg bg-[var(--sea)] px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Tirer un booster ({BOOSTER_COST} jetons)
            </button>
            {progress.duplicateCopies > 0 && (
              <button
                type="button"
                onClick={handleRecycleDuplicates}
                className="min-h-11 rounded-lg border border-[var(--line)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--sea)]"
              >
                Recycler {progress.duplicateCopies} doublon(s) (+
                {progress.duplicateCopies * DUPLICATE_RECYCLE_TOKENS} jetons)
              </button>
            )}
          </div>
        </div>

        <div aria-live="polite" className="mt-3">
          {statusMessage && (
            <p className="rounded-lg border border-[var(--line)] bg-[var(--foam)] px-3 py-2 text-sm font-medium">
              {statusMessage}
            </p>
          )}
        </div>

        {boosterSlots.length > 0 && (
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold">Cartes tirées</h3>
              <button
                type="button"
                onClick={handleRevealAll}
                className="min-h-11 rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--sea)]"
              >
                Tout retourner
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {boosterSlots.map((slot) => (
                <CardItem
                  key={slot.slotKey}
                  card={slot.card}
                  ownedCount={wallet.collection[slot.card.id] ?? 1}
                  flipped={slot.revealed}
                  boosterUnrevealed={!slot.revealed}
                  isNew={slot.isNew}
                  onFlip={() => handleRevealSlot(slot.slotKey)}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Roulette des spots du jour */}
      <SpotRoulette spots={spots} />

      {/* Album des 18 cartes */}
      <section aria-labelledby="album-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="album-heading" className="text-2xl font-extrabold">
              Album des cartes (faits réels &amp; sourcés)
            </h2>
            <p className="mt-1 text-sm text-[var(--mute)]">
              Cliquez sur une carte débloquée pour la retourner et lire son fait scientifique sourcé.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {progress.byCategory.map((cat) => (
              <span
                key={cat.category}
                className={`rounded-full border px-3 py-1 font-semibold ${
                  cat.complete
                    ? 'border-[var(--ok)] bg-[var(--ok)] text-white'
                    : 'border-[var(--line)] bg-[var(--foam)]'
                }`}
              >
                {cat.label} : {cat.owned}/{cat.total}
              </span>
            ))}
          </div>
        </div>

        {/* Filtres accessibles */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
          <button
            type="button"
            aria-pressed={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-bold ${
              categoryFilter === 'all'
                ? 'border-[var(--sea)] bg-[var(--sea)] text-white'
                : 'border-[var(--line)] bg-[var(--background)]'
            }`}
          >
            Toutes ({CASINO_CARDS.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={categoryFilter === cat}
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-bold ${
                categoryFilter === cat
                  ? 'border-[var(--sea)] bg-[var(--sea)] text-white'
                  : 'border-[var(--line)] bg-[var(--background)]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par rareté">
          <button
            type="button"
            aria-pressed={rarityFilter === 'all'}
            onClick={() => setRarityFilter('all')}
            className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-semibold ${
              rarityFilter === 'all'
                ? 'border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
                : 'border-[var(--line)] bg-[var(--background)]'
            }`}
          >
            Toutes raretés
          </button>
          {RARITIES.map((rar) => (
            <button
              key={rar}
              type="button"
              aria-pressed={rarityFilter === rar}
              onClick={() => setRarityFilter(rar)}
              className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-semibold ${
                rarityFilter === rar
                  ? 'border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
                  : 'border-[var(--line)] bg-[var(--background)]'
              }`}
            >
              {RARITY_LABELS[rar]}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCards.map((card) => {
            const count = wallet.collection[card.id] ?? 0;
            return (
              <CardItem
                key={card.id}
                card={card}
                ownedCount={count}
                flipped={Boolean(flippedAlbumCards[card.id])}
                onFlip={() => toggleAlbumCard(card.id)}
              />
            );
          })}
        </div>
      </section>

      {/* Historique des jetons */}
      <section
        aria-labelledby="tx-heading"
        className="rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-6"
      >
        <h2 id="tx-heading" className="text-lg font-extrabold">
          Derniers mouvements de jetons ({wallet.waterman})
        </h2>
        <ul className="mt-3 divide-y divide-[var(--line)] text-sm">
          {wallet.transactions.slice(0, 8).map((tx) => (
            <li key={tx.id} className="flex items-center justify-between gap-4 py-2">
              <span>{tx.label}</span>
              <span
                className={`font-bold ${tx.amount >= 0 ? 'text-[var(--ok)]' : 'text-[var(--coral)]'}`}
              >
                {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} jetons
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
