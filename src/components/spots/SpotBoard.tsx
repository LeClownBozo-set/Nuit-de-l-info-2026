import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import {
  degreesToCardinal,
  surfScoreLevel,
  waterTone,
  waveHeightLevel,
  wavePeriodLevel,
  windTone,
  type CellLevel,
  type CellTone,
  type SpotOverview,
} from '@/lib/conditions';
import { DirectionArrow, formatDecimalFr } from './SpotBadges';

const LEVEL_CLASSES: Record<CellLevel, string> = {
  1: 'bg-[var(--s1)] text-[var(--s1-ink)]',
  2: 'bg-[var(--s2)] text-[var(--s2-ink)]',
  3: 'bg-[var(--s3)] text-[var(--s3-ink)]',
  4: 'bg-[var(--s4)] text-[var(--s4-ink)]',
  5: 'bg-[var(--s5)] text-[var(--s5-ink)]',
};

const TONE_CLASSES: Record<CellTone, string> = {
  good: 'bg-[var(--cell-good)] text-[var(--cell-ink)]',
  warn: 'bg-[var(--cell-warn)] text-[var(--cell-ink)]',
  bad: 'bg-[var(--cell-bad)] text-[var(--cell-ink)]',
  none: 'bg-[var(--foam)] text-[var(--mute)]',
};

const TIDE_LABELS = { rising: 'Montante', falling: 'Descendante', unknown: 'Inconnue' } as const;

function Cell({ className, children }: Readonly<{ className: string; children: ReactNode }>) {
  return <td className={`rounded-sm px-2 py-2 text-center align-middle font-display ${className}`}>{children}</td>;
}

function Sub({ children }: Readonly<{ children: ReactNode }>) {
  return <span className="block text-[11px] leading-tight opacity-80">{children}</span>;
}

function BoardRow({ overview, showSpot }: Readonly<{ overview: SpotOverview; showSpot: boolean }>) {
  const { spot, conditions, stats, surfScore, tideStatus, alerts } = overview;
  const windCardinal = degreesToCardinal(conditions.windDirDeg);
  const score = stats.waterQualityScore;

  return (
    <tr className="group">
      {showSpot && (
        <th
          scope="row"
          className="sticky left-0 z-10 bg-[var(--background)] py-2 pr-3 text-left align-middle font-normal"
        >
          <Link href={`/spots/${spot.id}`} className="block min-w-32 group-hover:text-[var(--sea)]">
            <span className="font-head text-base font-bold leading-tight underline-offset-2 group-hover:underline">
              {spot.name}
            </span>
            <span className="flex items-center gap-1 text-xs text-[var(--mute)]">
              {spot.city}
              {alerts.hasAlert && (
                <span className="flex items-center gap-0.5 font-semibold text-[var(--coral)]">
                  <Icon name="alert" size={13} />
                  signalement
                </span>
              )}
            </span>
          </Link>
        </th>
      )}
      <Cell className={LEVEL_CLASSES[surfScoreLevel(surfScore.score)]}>
        <span className="text-lg font-bold">{surfScore.score}</span>
        <Sub>{surfScore.label}</Sub>
      </Cell>
      <Cell className={LEVEL_CLASSES[waveHeightLevel(conditions.waveHeightM)]}>
        <span className="font-semibold">{formatDecimalFr(conditions.waveHeightM)}</span>
        <Sub>m</Sub>
      </Cell>
      <Cell className={LEVEL_CLASSES[wavePeriodLevel(conditions.wavePeriodS)]}>
        <span className="font-semibold">{conditions.wavePeriodS}</span>
        <Sub>s</Sub>
      </Cell>
      <Cell className={TONE_CLASSES[windTone(surfScore.windOrientation)]}>
        <span className="inline-flex items-center gap-1 font-semibold">
          <DirectionArrow deg={conditions.windDirDeg} label={`Vent de secteur ${windCardinal}`} />
          {conditions.windKmh}
        </span>
        <Sub>{surfScore.windOrientationLabel}</Sub>
      </Cell>
      <Cell className="bg-[var(--foam)]">
        <span className="text-xs font-semibold">{TIDE_LABELS[tideStatus.trend]}</span>
        <Sub>{tideStatus.nextEventLabel ?? 'horaire inconnu'}</Sub>
      </Cell>
      <Cell className={TONE_CLASSES[waterTone(score)]}>
        {score === null ? (
          <>
            <span aria-hidden="true">–</span>
            <span className="sr-only">Pas assez de fiches pour noter l’eau</span>
            <Sub>{stats.sessionsCount} fiche{stats.sessionsCount > 1 ? 's' : ''}</Sub>
          </>
        ) : (
          <>
            <span className="font-semibold">{score}</span>
            <Sub>/100</Sub>
          </>
        )}
      </Cell>
      <Cell className="bg-[var(--foam)]">
        {conditions.seaTempC === undefined ? '–' : formatDecimalFr(conditions.seaTempC)}
        <Sub>°C</Sub>
      </Cell>
    </tr>
  );
}

const COLUMNS = ['Score', 'Houle', 'Période', 'Vent km/h', 'Marée', 'Eau /100', 'Eau °C'];

/** Bulletin des spots : une ligne par spot, des cases colorées qu'on lit sans lire les chiffres. */
export function SpotBoard({
  overviews,
  showSpot = true,
}: Readonly<{ overviews: SpotOverview[]; /** Masquée sur la page d'un spot : la ligne parle déjà de lui. */ showSpot?: boolean }>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] border-separate [border-spacing:3px] text-sm">
        <caption className="sr-only">Bulletin des spots : score, houle, vent, marée et qualité de l’eau</caption>
        <thead>
          <tr className="font-display text-[11px] tracking-wide text-[var(--mute)] uppercase">
            {showSpot && (
              <th scope="col" className="sticky left-0 z-10 bg-[var(--background)] pb-1 text-left font-medium">
                Spot
              </th>
            )}
            {COLUMNS.map((label) => (
              <th key={label} scope="col" className="pb-1 text-center font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {overviews.map((overview) => (
            <BoardRow key={overview.spot.id} overview={overview} showSpot={showSpot} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Légende des couleurs du bulletin. */
export function BoardLegend() {
  const levels: CellLevel[] = [1, 2, 3, 4, 5];
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--mute)]">
      <span className="flex items-center gap-1.5">
        faible
        {levels.map((level) => (
          <span key={level} aria-hidden="true" className={`h-3 w-5 rounded-sm ${LEVEL_CLASSES[level]}`} />
        ))}
        fort
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className={`h-3 w-5 rounded-sm ${TONE_CLASSES.good}`} />
        favorable
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className={`h-3 w-5 rounded-sm ${TONE_CLASSES.warn}`} />
        moyen
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className={`h-3 w-5 rounded-sm ${TONE_CLASSES.bad}`} />
        défavorable
      </span>
    </div>
  );
}
