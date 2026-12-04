import { Icon } from '@/components/icons';
import type { WaterQualityBadge, WaterQualityTone } from '@/lib/conditions';

const WATER_TONE_CLASSES: Record<WaterQualityTone, string> = {
  ok: 'text-[var(--ok)]',
  warn: 'text-[var(--warn)]',
  danger: 'text-[var(--coral)]',
  neutral: 'text-[var(--mute)]',
};

export function formatDecimalFr(value: number): string {
  return value.toFixed(1).replace('.', ',');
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
