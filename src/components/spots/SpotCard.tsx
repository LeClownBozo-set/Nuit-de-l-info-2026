import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { degreesToCardinal, type SpotOverview } from '@/lib/conditions';
import { DirectionArrow, formatDecimalFr, SurfScoreBadge, WaterQualityPill } from './SpotBadges';

function windToneClass(orientation: SpotOverview['surfScore']['windOrientation']): string {
  if (orientation === 'glassy' || orientation === 'offshore') return 'text-[var(--ok)]';
  if (orientation === 'onshore') return 'text-[var(--coral)]';
  return 'text-[var(--mute)]';
}

function tideShortLabel(trend: SpotOverview['tideStatus']['trend']): string {
  if (trend === 'rising') return 'Montante';
  if (trend === 'falling') return 'Descendante';
  return 'Inconnue';
}

/** Liseré du haut de carte : la couleur dit d'un coup d'œil si ça vaut le déplacement. */
function scoreStripeClass(score: number): string {
  if (score >= 3) return 'border-t-[var(--sea)]';
  if (score === 2) return 'border-t-[var(--warn)]';
  return 'border-t-[var(--line)]';
}

function Reading({ icon, label, value, detail }: Readonly<{ icon: IconName; label: string; value: string; detail: ReactNode }>) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-[var(--mute)]">
        <Icon name={icon} size={16} className="text-[var(--sea)]" />
        {label}
      </dt>
      <dd className="mt-1 font-display text-base font-bold leading-tight">{value}</dd>
      <dd className="mt-0.5 flex items-center gap-1 text-xs text-[var(--mute)]">{detail}</dd>
    </div>
  );
}

/** Carte spot mobile-first : lisible en un coup d'œil depuis le parking. */
export function SpotCard({ overview }: Readonly<{ overview: SpotOverview }>) {
  const { spot, conditions, stats, surfScore, tideStatus, waterBadge, alerts } = overview;
  const waveCardinal = degreesToCardinal(conditions.waveDirDeg);
  const windCardinal = degreesToCardinal(conditions.windDirDeg);

  return (
    <article className="h-full">
      <Link
        href={`/spots/${spot.id}`}
        className={`flex h-full flex-col gap-4 rounded-xl border border-t-4 border-[var(--line)] ${scoreStripeClass(surfScore.score)} bg-[var(--background)] p-4 transition hover:border-[var(--sea)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sea)]`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight">{spot.name}</h2>
            <p className="flex items-center gap-1 text-xs text-[var(--mute)]">
              <Icon name="pin" size={14} />
              {spot.city}
            </p>
          </div>
          <SurfScoreBadge surfScore={surfScore} />
        </div>

        <dl className="grid grid-cols-3 gap-3">
          <Reading
            icon="waves"
            label="Houle"
            value={`${formatDecimalFr(conditions.waveHeightM)} m`}
            detail={
              <>
                {conditions.wavePeriodS} s ·
                <DirectionArrow deg={conditions.waveDirDeg} label={`Houle de secteur ${waveCardinal}`} />
                {waveCardinal}
              </>
            }
          />
          <Reading
            icon="wind"
            label="Vent"
            value={`${conditions.windKmh} km/h`}
            detail={
              <span className={`flex items-center gap-1 font-semibold ${windToneClass(surfScore.windOrientation)}`}>
                <DirectionArrow deg={conditions.windDirDeg} label={`Vent de secteur ${windCardinal}`} />
                {surfScore.windOrientationLabel}
              </span>
            }
          />
          <Reading
            icon="tide"
            label="Marée"
            value={tideShortLabel(tideStatus.trend)}
            detail={<span className="truncate">{tideStatus.nextEventLabel ?? 'Horaire inconnu'}</span>}
          />
        </dl>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--line)] pt-3 text-xs">
          <WaterQualityPill score={stats.waterQualityScore} badge={waterBadge} />
          {conditions.seaTempC !== undefined && (
            <span className="flex items-center gap-1 text-[var(--mute)]">
              <Icon name="thermometer" size={15} />
              {formatDecimalFr(conditions.seaTempC)} °C
            </span>
          )}
          {alerts.hasAlert && (
            <span className="flex items-center gap-1 font-semibold text-[var(--coral)]">
              <Icon name="alert" size={15} />
              Signalement récent
            </span>
          )}
          <span className="ml-auto text-[var(--mute)]">
            {stats.sessionsCount} {stats.sessionsCount > 1 ? 'fiches' : 'fiche'}
          </span>
        </div>
      </Link>
    </article>
  );
}
