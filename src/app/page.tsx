import Link from 'next/link';
import { ConditionsOriginBadge, formatDecimalFr } from '@/components/spots/SpotBadges';
import { SpotsExplorer } from '@/components/spots/SpotsExplorer';
import {
  buildCoastMapGeometry,
  buildSpotsOverview,
  fetchConditionsForSpots,
  pickFeaturedSpot,
} from '@/lib/conditions';
import { listSessions, listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const now = new Date();
  const [spots, sessions] = await Promise.all([listSpots(), listSessions()]);
  const conditionsBySpot = await fetchConditionsForSpots(spots, now);
  const overviews = buildSpotsOverview(spots, sessions, conditionsBySpot, now);
  const featured = pickFeaturedSpot(overviews);
  const mapGeometry = buildCoastMapGeometry(spots);
  const origin = overviews.some((item) => item.conditions.origin === 'live') ? 'live' : 'mock';
  const alertSpotsCount = overviews.filter((item) => item.alerts.hasAlert).length;

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <ConditionsOriginBadge origin={origin} />
            {alertSpotsCount > 0 && (
              <span className="inline-flex items-center rounded-full border border-[var(--coral)]/40 bg-[var(--coral)]/12 px-2.5 py-1 text-xs font-semibold text-[var(--coral)]">
                {alertSpotsCount} {alertSpotsCount > 1 ? 'spots avec signalement récent' : 'spot avec signalement récent'}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Où surfer aujourd&apos;hui ?</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--mute)] sm:text-base">
            Houle, marée, vent et qualité de l&apos;eau au même endroit — enrichis par les fiches post-session de la
            communauté Surfrider.
          </p>
        </div>

        <Link
          href="/session/new"
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-[var(--coral)] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--coral)]"
        >
          Je sors de l&apos;eau → débrief 30 s
        </Link>
      </div>

      {featured && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--sea)]/25 bg-[var(--foam)] px-4 py-3 text-sm">
          <p>
            <span className="font-bold text-[var(--sea)]">Meilleur créneau en ce moment :</span>{' '}
            <Link href={`/spots/${featured.spot.id}`} className="font-extrabold underline hover:text-[var(--sea)]">
              {featured.spot.name} ({featured.spot.city})
            </Link>{' '}
            — {featured.surfScore.score}/5 ({featured.surfScore.label}),{' '}
            {formatDecimalFr(featured.conditions.waveHeightM)} m · {featured.conditions.wavePeriodS} s, vent{' '}
            {featured.surfScore.windOrientationLabel.toLowerCase()} ({featured.conditions.windKmh} km/h).
          </p>
          <Link
            href={`/spots/${featured.spot.id}`}
            className="font-bold text-[var(--sea)] hover:underline"
          >
            Voir le détail →
          </Link>
        </div>
      )}

      <SpotsExplorer overviews={overviews} mapGeometry={mapGeometry} />
    </section>
  );
}
