'use client';

import Link from 'next/link';
import { useState } from 'react';
import { spinDailySpotRoulette } from '@/lib/casino/roulette';
import { playCasinoSound } from '@/lib/casino/sound';
import { getOrCreateWallet } from '@/lib/casino/storage';
import { notifyCasinoChange, useCasinoState, usePrefersReducedMotion } from '@/lib/casino/useCasinoStore';
import type { Spot } from '@/lib/types';

interface SpotRouletteProps {
  spots: readonly Spot[];
}

export function SpotRoulette({ spots }: Readonly<SpotRouletteProps>) {
  const casinoState = useCasinoState();
  const reducedMotion = usePrefersReducedMotion();
  const { wallet } = getOrCreateWallet(casinoState, casinoState.activeWaterman);
  const [spinMessage, setSpinMessage] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);

  const selectedSpot = spots.find((s) => s.id === wallet.lastRouletteSpotId) ?? null;

  function handleSpin() {
    if (spots.length === 0 || isSpinning) return;
    if (reducedMotion) {
      const res = spinDailySpotRoulette(casinoState.activeWaterman, spots);
      notifyCasinoChange();
      setSpinMessage(res.message);
      if (res.ok) playCasinoSound('chips');
      return;
    }

    setIsSpinning(true);
    playCasinoSound('chips');
    window.setTimeout(() => {
      const res = spinDailySpotRoulette(casinoState.activeWaterman, spots);
      notifyCasinoChange();
      setSpinMessage(res.message);
      setIsSpinning(false);
      if (res.ok) playCasinoSound('jackpot');
    }, 450);
  }

  return (
    <section
      aria-labelledby="roulette-spots-heading"
      className="rounded-2xl border border-[var(--line)] bg-[var(--foam)] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--sea)]">
            1 tour gratuit par jour
          </p>
          <h2 id="roulette-spots-heading" className="mt-1 text-2xl font-extrabold">
            🎡 Roulette des spots du jour
          </h2>
        </div>
        <button
          type="button"
          onClick={handleSpin}
          disabled={isSpinning || spots.length === 0}
          className="min-h-11 rounded-lg bg-[var(--sea)] px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {isSpinning ? 'La bille tourne…' : 'Lancer la roulette'}
        </button>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {spots.map((spot, idx) => {
          const isPicked = selectedSpot?.id === spot.id;
          const isEven = idx % 2 === 0;
          return (
            <li
              key={spot.id}
              className={`rounded-lg border px-3 py-2 text-xs transition ${
                isPicked
                  ? 'border-[var(--coral)] bg-[var(--background)] font-bold ring-2 ring-[var(--coral)]'
                  : 'border-[var(--line)] bg-[var(--background)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full ${
                  isEven ? 'bg-[var(--coral)]' : 'bg-[var(--foreground)]'
                }`}
              />
              <span>{spot.name}</span>
              <span className="block pl-4 text-[11px] text-[var(--mute)]">{spot.city}</span>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite" className="mt-4">
        {spinMessage && (
          <p className="rounded-lg border border-[var(--line)] bg-[var(--background)] p-3 text-sm font-medium">
            {spinMessage}
          </p>
        )}
        {selectedSpot && (
          <div className="mt-3 flex flex-wrap gap-3">
            <Link
              href={`/spots/${selectedSpot.id}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] bg-[var(--background)] px-4 py-2 text-sm font-semibold hover:border-[var(--sea)]"
            >
              Voir les cotes de {selectedSpot.name}
            </Link>
            <Link
              href={`/session/new?spot=${encodeURIComponent(selectedSpot.id)}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--coral)] px-4 py-2 text-sm font-bold text-white hover:opacity-90"
            >
              Faites vos jeux · Débriefer {selectedSpot.name}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
