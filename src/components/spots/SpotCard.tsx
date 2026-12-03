import Link from 'next/link';
import { degreesToCardinal, type SpotOverview } from '@/lib/conditions';
import { DirectionArrow, formatDecimalFr, SurfScoreBadge, WaterQualityPill } from './SpotBadges';

function windToneClass(orientation: SpotOverview['surfScore']['windOrientation']): string {
  if (orientation === 'glassy' || orientation === 'offshore') return 'text-[var(--ok)]';
  if (orientation === 'onshore') return 'text-[var(--coral)]';
  return 'text-[var(--mute)]';
}

function tideSymbol(trend: SpotOverview['tideStatus']['trend']): string {
  if (trend === 'rising') return '↑';
  if (trend === 'falling') return '↓';
  return '•';
}

function tideShortLabel(trend: SpotOverview['tideStatus']['trend']): string {
  if (trend === 'rising') return 'Montante';
  if (trend === 'falling') return 'Descendante';
  return 'Inconnue';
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
        className="flex h-full flex-col justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--background)] p-4 transition hover:border-[var(--sea)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sea)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight">{spot.name}</h2>
            <p className="text-xs font-medium text-[var(--mute)]">{spot.city}</p>
          </div>
          <SurfScoreBadge surfScore={surfScore} />
        </div>

        <dl className="grid grid-cols-3 gap-2 rounded-lg bg-[var(--foam)] p-2.5 text-xs">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--mute)]">Houle</dt>
            <dd className="mt-0.5 font-display text-sm font-extrabold">
              {formatDecimalFr(conditions.waveHeightM)} m · {conditions.wavePeriodS} s
            </dd>
            <dd className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--mute)]">
              <DirectionArrow deg={conditions.waveDirDeg} label={`Houle de secteur ${waveCardinal}`} />
              <span>{waveCardinal}</span>
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--mute)]">Vent</dt>
            <dd className="mt-0.5 font-display text-sm font-extrabold">{conditions.windKmh} km/h</dd>
            <dd className={`mt-0.5 flex items-center gap-1 text-[11px] font-semibold ${windToneClass(surfScore.windOrientation)}`}>
              <DirectionArrow deg={conditions.windDirDeg} label={`Vent de secteur ${windCardinal}`} />
              <span>{surfScore.windOrientationLabel}</span>
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--mute)]">Marée</dt>
            <dd className="mt-0.5 font-display text-sm font-extrabold">
              <span aria-hidden="true">{tideSymbol(tideStatus.trend)} </span>
              {tideShortLabel(tideStatus.trend)}
            </dd>
            <dd className="mt-0.5 truncate text-[11px] text-[var(--mute)]">
              {tideStatus.nextEventLabel ?? 'Horaire non dispo'}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <WaterQualityPill score={stats.waterQualityScore} badge={waterBadge} />
            {conditions.seaTempC !== undefined && (
              <span className="rounded-full border border-[var(--line)] px-2 py-0.5 font-medium text-[var(--mute)]">
                Eau {formatDecimalFr(conditions.seaTempC)} °C
              </span>
            )}
            {alerts.hasAlert && (
              <span className="rounded-full border border-[var(--coral)]/40 bg-[var(--coral)]/12 px-2 py-0.5 font-semibold text-[var(--coral)]">
                Signalement récent
              </span>
            )}
          </div>
          <span className="font-semibold text-[var(--sea)]">
            {stats.sessionsCount} {stats.sessionsCount > 1 ? 'fiches' : 'fiche'} →
          </span>
        </div>
      </Link>
    </article>
  );
}
