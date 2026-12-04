'use client';

import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { cardNumber, tiltFromPointer } from '@/lib/casino/cardFace';
import { CATEGORY_LABELS, RARITY_LABELS, type CardRarity, type CasinoCard } from '@/lib/casino/cards';
import { playCasinoSound } from '@/lib/casino/sound';
import { usePrefersReducedMotion } from '@/lib/casino/useCasinoStore';
import { CardArt } from './CardArt';

interface CardItemProps {
  card: CasinoCard;
  ownedCount: number;
  flipped: boolean;
  onFlip: () => void;
  /** En mode booster, la carte arrive face cachée (dos Line-up) tant qu'elle n'est pas révélée. */
  boosterUnrevealed?: boolean;
  /** Carte d'un booster : on la retourne pour découvrir son recto illustré. */
  inBooster?: boolean;
  isNew?: boolean;
}

/*
 * Une carte est un objet imprimé : cadre, papier et encres fixes, identiques en mode clair et sombre.
 * Les tailles sont en cqw (largeur de la carte) pour que tout reste proportionné, comme une vraie carte.
 */
const PAPER = '#f8f4ea';
const INK = '#1d2a33';

const FRAME: Record<CardRarity, { color: string; symbol: string; holo: boolean }> = {
  commune: { color: '#bfb193', symbol: '●', holo: false },
  rare: { color: '#0d5b77', symbol: '◆', holo: true },
  legendaire: { color: '#b8862a', symbol: '★', holo: true },
};

const SHINE: CSSProperties = {
  background: 'radial-gradient(circle at var(--sx, 50%) var(--sy, 50%), rgb(255 255 255 / 0.45), transparent 45%)',
  mixBlendMode: 'soft-light',
};

const HOLO: CSSProperties = {
  background:
    'linear-gradient(115deg, transparent 25%, rgb(255 80 170 / 0.35), rgb(80 210 255 / 0.35), rgb(255 230 90 / 0.35), transparent 75%)',
  backgroundSize: '250% 250%',
  backgroundPosition: 'var(--sx, 50%) var(--sy, 50%)',
  mixBlendMode: 'color-dodge',
};

/** Cadre coloré selon la rareté, papier à l'intérieur, reflets qui apparaissent au survol. */
function CardFrame({ rarity, children }: Readonly<{ rarity: CardRarity; children: ReactNode }>) {
  const frame = FRAME[rarity];
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[5cqw] p-[2.6cqw] shadow-md transition-shadow group-hover:shadow-xl"
      style={{ backgroundColor: frame.color }}
    >
      <div className="flex h-full flex-col rounded-[3cqw] p-[3cqw]" style={{ backgroundColor: PAPER, color: INK }}>
        {children}
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100" style={SHINE} />
      {frame.holo && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-70" style={HOLO} />
      )}
    </div>
  );
}

function Stickers({ isNew, ownedCount }: Readonly<{ isNew: boolean; ownedCount: number }>) {
  if (!isNew && ownedCount <= 1) return null;
  return (
    <span className="flex gap-[1.5cqw]">
      {isNew && <span className="rounded-full bg-[#2b6e45] px-[2.5cqw] py-[0.5cqw] font-bold text-white">Nouvelle</span>}
      {ownedCount > 1 && <span className="rounded-full border border-current px-[2.5cqw] py-[0.5cqw] font-bold">×{ownedCount}</span>}
    </span>
  );
}

function CardFront({ card, isNew, ownedCount }: Readonly<{ card: CasinoCard; isNew: boolean; ownedCount: number }>) {
  const frame = FRAME[card.rarity];
  return (
    <CardFrame rarity={card.rarity}>
      <div className="flex items-start justify-between gap-[2cqw]">
        <h3 className="font-head text-[6.4cqw] leading-tight font-bold">{card.title}</h3>
        <span aria-hidden="true" className="text-[6cqw] leading-none" style={{ color: frame.color }}>
          {frame.symbol}
        </span>
      </div>
      <div className="relative mt-[2.5cqw] aspect-[4/3] overflow-hidden rounded-[2cqw] border-[0.6cqw]" style={{ borderColor: frame.color }}>
        <CardArt category={card.category} />
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-[20cqw] drop-shadow-lg">
          {card.emoji}
        </span>
      </div>
      <p className="mt-[2cqw] flex justify-between font-display text-[3.6cqw] tracking-wide uppercase opacity-70">
        <span>
          {CATEGORY_LABELS[card.category]} · {RARITY_LABELS[card.rarity]}
        </span>
        <span>{cardNumber(card.id)}</span>
      </p>
      <p className="mt-[2cqw] flex-1 border-t pt-[2cqw] text-[5cqw] leading-snug italic" style={{ borderColor: frame.color }}>
        {card.tagline}
      </p>
      <div className="mt-[2cqw] flex items-center justify-between text-[3.4cqw] opacity-80">
        <Stickers isNew={isNew} ownedCount={ownedCount} />
        <span className="ml-auto">Retourner ↻</span>
      </div>
    </CardFrame>
  );
}

function CardFact({ card }: Readonly<{ card: CasinoCard }>) {
  return (
    <CardFrame rarity={card.rarity}>
      <p className="font-display text-[3.6cqw] tracking-wide uppercase opacity-70">Le fait · {cardNumber(card.id)}</p>
      <h3 className="mt-[1.5cqw] font-head text-[6cqw] leading-tight font-bold">{card.title}</h3>
      <p className="mt-[3cqw] flex-1 text-[5cqw] leading-snug">{card.fact}</p>
      <p className="border-t pt-[2cqw] text-[3.3cqw] leading-snug opacity-75" style={{ borderColor: FRAME[card.rarity].color }}>
        Source : {card.source}
      </p>
    </CardFrame>
  );
}

/** Dos des cartes Line-up, celui qu'on voit en ouvrant un paquet. */
function CardBackDesign() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[5cqw] bg-[#0b4560] p-[2.6cqw] shadow-md transition-shadow group-hover:shadow-xl">
      <div className="relative flex h-full items-center justify-center rounded-[3cqw] border-[0.6cqw] border-[#8fd3e8]/40">
        <svg viewBox="0 0 100 140" aria-hidden="true" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          {[18, 30, 42, 54].map((r) => (
            <ellipse key={r} cx="50" cy="70" rx={r} ry={r * 1.25} fill="none" stroke="#8fd3e8" strokeOpacity=".25" strokeWidth=".6" />
          ))}
        </svg>
        <div className="relative text-center text-[#eef6f8]">
          <p className="font-head text-[10cqw] leading-none font-bold">Line-up</p>
          <p className="mt-[1.5cqw] font-display text-[3.6cqw] tracking-widest uppercase opacity-80">avec Surfrider</p>
        </div>
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100" style={SHINE} />
    </div>
  );
}

/** Emplacement vide de l'album : la carte n'est pas encore obtenue. */
function LockedCard({ card }: Readonly<{ card: CasinoCard }>) {
  return (
    <div aria-label={`${card.title}, carte pas encore obtenue`} className="@container mx-auto w-full max-w-xs">
      <div className="flex aspect-[5/7] flex-col items-center justify-center rounded-[5cqw] border-2 border-dashed border-[var(--line)] p-[6cqw] text-center text-[var(--mute)]">
        <span aria-hidden="true" className="font-head text-[22cqw] leading-none font-bold opacity-40">
          ?
        </span>
        <p className="mt-[3cqw] font-display text-[4.4cqw] tracking-wide uppercase">{cardNumber(card.id)}</p>
        <p className="mt-[1cqw] text-[4.8cqw]">
          {CATEGORY_LABELS[card.category]} · {RARITY_LABELS[card.rarity]}
        </p>
      </div>
    </div>
  );
}

function faceStyle(reducedMotion: boolean, visible: boolean, back: boolean): CSSProperties {
  return {
    backfaceVisibility: 'hidden',
    transform: back && !reducedMotion ? 'rotateY(180deg)' : undefined,
    display: reducedMotion && !visible ? 'none' : undefined,
  };
}

function cardLabel(card: CasinoCard, boosterUnrevealed: boolean, flipped: boolean): string {
  if (boosterUnrevealed) return `Carte face cachée, cliquer pour découvrir ${card.title}`;
  const action = flipped ? 'voir le recto' : 'retourner pour lire le fait sourcé';
  return `${card.title} (${RARITY_LABELS[card.rarity]}), ${action}`;
}

/** Inclinaison sous le pointeur, pilotée par des variables CSS posées sans re-rendu. */
function tiltStyle(reducedMotion: boolean): CSSProperties {
  if (reducedMotion) return {};
  return {
    transformStyle: 'preserve-3d',
    transform: 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) scale(var(--sc, 1))',
  };
}

/** Retournement de la carte ; sans animation, les faces s'affichent tour à tour (voir faceStyle). */
function flipStyle(reducedMotion: boolean, flipped: boolean): CSSProperties {
  if (reducedMotion) return { transformStyle: 'flat' };
  return {
    transformStyle: 'preserve-3d',
    transform: flipped ? 'rotateY(180deg)' : undefined,
    transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
  };
}

const TILT_RESET: Record<string, string> = { '--rx': '0deg', '--ry': '0deg', '--sx': '50%', '--sy': '50%', '--sc': '1' };

export function CardItem({
  card,
  ownedCount,
  flipped,
  onFlip,
  boosterUnrevealed = false,
  inBooster = false,
  isNew = false,
}: Readonly<CardItemProps>) {
  const reducedMotion = usePrefersReducedMotion();
  const tiltRef = useRef<HTMLDivElement>(null);

  if (ownedCount === 0 && !boosterUnrevealed) return <LockedCard card={card} />;

  function setTilt(values: Record<string, string>) {
    const el = tiltRef.current;
    if (!el) return;
    for (const [name, value] of Object.entries(values)) el.style.setProperty(name, value);
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (reducedMotion || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const tilt = tiltFromPointer(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
    setTilt({
      '--rx': `${tilt.rotateX}deg`,
      '--ry': `${tilt.rotateY}deg`,
      '--sx': `${tilt.shineX}%`,
      '--sy': `${tilt.shineY}%`,
      '--sc': '1.04',
    });
  }

  function handleClick() {
    playCasinoSound('card-flip');
    onFlip();
  }

  // Dans un booster, le dos Line-up cache le recto ; dans l'album, le recto cache le fait sourcé.
  const faceA = inBooster ? <CardBackDesign /> : <CardFront card={card} isNew={isNew} ownedCount={ownedCount} />;
  const faceB = inBooster ? <CardFront card={card} isNew={isNew} ownedCount={ownedCount} /> : <CardFact card={card} />;

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt(TILT_RESET)}
      aria-pressed={flipped}
      aria-label={cardLabel(card, boosterUnrevealed, flipped)}
      style={{ perspective: '900px' }}
      className="group @container mx-auto block aspect-[5/7] w-full max-w-xs text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--sea)]"
    >
      <div
        ref={tiltRef}
        className="relative h-full w-full transition-transform duration-150 ease-out"
        style={tiltStyle(reducedMotion)}
      >
        <div
          className="relative h-full w-full"
          style={flipStyle(reducedMotion, flipped)}
        >
          <div className="absolute inset-0" style={faceStyle(reducedMotion, !flipped, false)}>
            {faceA}
          </div>
          <div className="absolute inset-0" style={faceStyle(reducedMotion, flipped, true)}>
            {faceB}
          </div>
        </div>
      </div>
    </button>
  );
}
