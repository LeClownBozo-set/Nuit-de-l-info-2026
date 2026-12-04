import { Icon } from '@/components/icons';
import type { SurfScore, WaterQualityBadge, WaterQualityTone } from '@/lib/conditions';

const SCORE_LEVELS = [1, 2, 3, 4, 5] as const;

const WATER_TONE_CLASSES: Record<WaterQualityTone, string> = {
  ok: 'text-[var(--ok)]',
  warn: 'text-[var(--warn)]',
  danger: 'text-[var(--coral)]',
  neutral: 'text-[var(--mute)]',
};

const SCORE_BADGE_CLASSES = {
  high: 'text-[var(--sea)]',
  medium: 'text-[var(--warn)]',
  low: 'text-[var(--mute)]',
} as const;

export function formatDecimalFr(value: number): string {
  return value.toFixed(1).replace('.', ',');
}

function scoreTone(score: SurfScore['score']): keyof typeof SCORE_BADGE_CLASSES {
  if (score >= 3) return 'high';
  if (score === 2) return 'medium';
  return 'low';
}

/** Indicateur « ça rentre ? » (0 à 5) avec barres de houle et libellé clair. */
export function SurfScoreBadge({ surfScore, size = 'sm' }: Readonly<{ surfScore: SurfScore; size?: 'sm' | 'lg' }>) {
  const tone = scoreTone(surfScore.score);
  const textSize = size === 'lg' ? 'text-base' : 'text-sm';

  return (
    <span
      aria-label={`Score surf : ${surfScore.score} sur 5, ${surfScore.label}`}
      className={`inline-flex shrink-0 items-center gap-2 font-semibold ${textSize} ${SCORE_BADGE_CLASSES[tone]}`}
    >
      <span className="inline-flex items-end gap-0.5" aria-hidden="true">
        {SCORE_LEVELS.map((level) => {
          const active = level <= surfScore.score;
          const heightPx = 6 + level * 2;
          return (
            <span
              key={level}
              style={{ height: `${heightPx}px` }}
              className={`w-1 rounded-sm ${active ? 'bg-current' : 'bg-current opacity-25'}`}
            />
          );
        })}
      </span>
      <span>
        {surfScore.score}/5 <span className="font-normal text-[var(--foreground)]">{surfScore.label}</span>
      </span>
    </span>
  );
}

/** Badge de qualité de l'eau basé sur waterQualityScore (0-100 ou null). */
export function WaterQualityPill({
  score,
  badge,
  detailed = false,
}: Readonly<{ score: number | null; badge: WaterQualityBadge; detailed?: boolean }>) {
  const text = detailed ? badge.label : badge.shortLabel;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${WATER_TONE_CLASSES[badge.tone]}`}
    >
      <Icon name="drop" size={15} />
      <span>{score === null ? `Eau : ${text}` : `Eau ${score}/100 · ${text}`}</span>
    </span>
  );
}

/** Origine de la mesure, dite en clair : prévisions Open-Meteo ou valeurs de démonstration. */
export function ConditionsOrigin({ origin }: Readonly<{ origin: 'live' | 'mock' }>) {
  return <>{origin === 'live' ? 'Prévisions Open-Meteo' : 'Prévisions indisponibles, valeurs de démonstration'}</>;
}

/** Flèche orientée dans le sens de propagation (0° = venant du Nord -> pointe vers le Sud). */
export function DirectionArrow({ deg, label }: Readonly<{ deg: number; label: string }>) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      aria-label={label}
      className="inline-block shrink-0"
      style={{ transform: `rotate(${deg}deg)` }}
    >
      <path
        d="M8 2.5v10m0 0-3.5-3.5M8 12.5l3.5-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
