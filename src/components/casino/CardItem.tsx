'use client';

import {
  CATEGORY_LABELS,
  RARITY_LABELS,
  type CardRarity,
  type CasinoCard,
} from '@/lib/casino/cards';
import { playCasinoSound } from '@/lib/casino/sound';
import { usePrefersReducedMotion } from '@/lib/casino/useCasinoStore';

interface CardItemProps {
  card: CasinoCard;
  ownedCount: number;
  flipped: boolean;
  onFlip: () => void;
  /** En mode booster, le verso caché représente le dos du paquet avant révélation. */
  boosterUnrevealed?: boolean;
  isNew?: boolean;
}

type RarityStyle = { border: string; badge: string };

const RARITY_STYLES: Record<CardRarity, RarityStyle> = {
  commune: {
    border: 'border-[var(--line)]',
    badge: 'bg-[var(--foam)] text-[var(--foreground)] border border-[var(--line)]',
  },
  rare: {
    border: 'border-[var(--sea)]',
    badge: 'bg-[var(--sea)] text-white',
  },
  legendaire: {
    border: 'border-[#c27d00] dark:border-[#f0a63a]',
    badge: 'bg-[#b26a00] text-white',
  },
};

function LockedCard({ card }: Readonly<{ card: CasinoCard }>) {
  return (
    <div
      aria-label={`${card.title} — carte verrouillée`}
      className="flex min-h-60 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] bg-[var(--foam)] p-4 text-center opacity-80"
    >
      <span aria-hidden="true" className="text-3xl">
        🃏
      </span>
      <p className="mt-2 text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
        {CATEGORY_LABELS[card.category]} · {RARITY_LABELS[card.rarity]}
      </p>
      <p className="mt-1 text-sm font-semibold">Carte à débloquer</p>
      <p className="mt-1 text-xs text-[var(--mute)]">Tirez un booster pour tenter de l’obtenir</p>
    </div>
  );
}

function BoosterBack() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <span aria-hidden="true" className="text-4xl">
        🎰
      </span>
      <p className="mt-3 font-display text-lg font-extrabold text-[var(--sea)]">Carte Surfrider</p>
      <p className="mt-1 text-xs font-medium text-[var(--mute)]">Cliquez pour retourner</p>
    </div>
  );
}

function CardFront({
  card,
  ownedCount,
  isNew,
  styles,
}: Readonly<{ card: CasinoCard; ownedCount: number; isNew: boolean; styles: RarityStyle }>) {
  return (
    <>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${styles.badge}`}>
            {RARITY_LABELS[card.rarity]}
          </span>
          <div className="flex items-center gap-1.5">
            {isNew && (
              <span className="rounded-full bg-[var(--ok)] px-2 py-0.5 text-xs font-bold text-white">Nouveau</span>
            )}
            {ownedCount > 1 && (
              <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-xs font-bold">
                ×{ownedCount}
              </span>
            )}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <span aria-hidden="true" className="text-3xl">
            {card.emoji}
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--mute)]">
              {CATEGORY_LABELS[card.category]}
            </p>
            <h3 className="text-base font-extrabold leading-snug">{card.title}</h3>
          </div>
        </div>
        <p className="mt-3 text-sm text-[var(--mute)]">{card.tagline}</p>
      </div>
      <p className="mt-4 text-xs font-semibold text-[var(--sea)]">Retourner pour lire le fait sourcé ↻</p>
    </>
  );
}

function CardBack({
  card,
  isNew,
  styles,
}: Readonly<{ card: CasinoCard; isNew: boolean; styles: RarityStyle }>) {
  return (
    <>
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${styles.badge}`}>
            {RARITY_LABELS[card.rarity]}
          </span>
          {isNew && (
            <span className="rounded-full bg-[var(--ok)] px-2 py-0.5 text-xs font-bold text-white">Nouveau</span>
          )}
        </div>
        <h3 className="mt-2 text-sm font-extrabold">
          {card.emoji} {card.title}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-[var(--foreground)]">{card.fact}</p>
      </div>
      <div className="mt-3 border-t border-[var(--line)] pt-2">
        <p className="text-[11px] font-medium text-[var(--mute)]">Source : {card.source}</p>
        <p className="mt-1 text-[11px] font-semibold text-[var(--sea)]">Cliquer pour retourner ↻</p>
      </div>
    </>
  );
}

function wrapperStyle(reducedMotion: boolean, flipped: boolean) {
  return {
    transformStyle: reducedMotion ? ('flat' as const) : ('preserve-3d' as const),
    transform: reducedMotion ? 'none' : flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
    transition: reducedMotion ? 'none' : 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
  };
}

function frontFaceStyle(reducedMotion: boolean, flipped: boolean) {
  return {
    backfaceVisibility: 'hidden' as const,
    display: reducedMotion && flipped ? ('none' as const) : ('flex' as const),
  };
}

function backFaceStyle(reducedMotion: boolean, flipped: boolean) {
  return {
    backfaceVisibility: 'hidden' as const,
    transform: reducedMotion ? 'none' : 'rotateY(180deg)',
    display: reducedMotion && !flipped ? ('none' as const) : ('flex' as const),
  };
}

function cardLabel(card: CasinoCard, boosterUnrevealed: boolean, flipped: boolean): string {
  if (boosterUnrevealed) return `Carte face cachée — cliquer pour retourner ${card.title}`;
  const action = flipped ? 'voir le recto' : 'retourner pour lire le fait sourcé';
  return `${card.title} (${RARITY_LABELS[card.rarity]}) — ${action}`;
}

function frontClassName(boosterUnrevealed: boolean, styles: RarityStyle): string {
  const border = boosterUnrevealed ? 'border-[var(--sea)] bg-[var(--foam)]' : styles.border;
  return `absolute inset-0 flex flex-col justify-between rounded-xl border-2 bg-[var(--background)] p-4 shadow-sm ${border}`;
}

export function CardItem({
  card,
  ownedCount,
  flipped,
  onFlip,
  boosterUnrevealed = false,
  isNew = false,
}: Readonly<CardItemProps>) {
  const reducedMotion = usePrefersReducedMotion();
  const styles = RARITY_STYLES[card.rarity];
  const isLocked = ownedCount === 0 && !boosterUnrevealed;

  function handleClick() {
    if (isLocked) return;
    playCasinoSound('card-flip');
    onFlip();
  }

  if (isLocked) return <LockedCard card={card} />;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={flipped}
      aria-label={cardLabel(card, boosterUnrevealed, flipped)}
      style={{ perspective: '1000px' }}
      className="group relative block min-h-60 w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sea)]"
    >
      <div style={wrapperStyle(reducedMotion, flipped)} className="relative h-full min-h-60 w-full">
        {/* Face A (ou dos du booster avant révélation) */}
        <div style={frontFaceStyle(reducedMotion, flipped)} className={frontClassName(boosterUnrevealed, styles)}>
          {boosterUnrevealed ? (
            <BoosterBack />
          ) : (
            <CardFront card={card} ownedCount={ownedCount} isNew={isNew} styles={styles} />
          )}
        </div>

        {/* Face B (Fait scientifique & source) */}
        <div
          style={backFaceStyle(reducedMotion, flipped)}
          className={`absolute inset-0 flex flex-col justify-between rounded-xl border-2 bg-[var(--foam)] p-4 shadow-sm ${styles.border}`}
        >
          <CardBack card={card} isNew={isNew} styles={styles} />
        </div>
      </div>
    </button>
  );
}
