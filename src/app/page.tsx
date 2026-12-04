import Link from 'next/link';
import { HowItWorks } from '@/components/spots/HowItWorks';
import { ConditionsOrigin, formatDecimalFr } from '@/components/spots/SpotBadges';
import { SpotsExplorer } from '@/components/spots/SpotsExplorer';
import {
  buildCoastMapGeometry,
  buildSpotsOverview,
  fetchConditionsForSpots,
  pickFeaturedSpot,
  RECENT_ALERT_DAYS,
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
          <h1 className="text-3xl font-extrabold sm:text-4xl">Où surfer aujourd&apos;hui ?</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--mute)] sm:text-base">
            Houle, vent et marée des spots de la côte atlantique, avec la qualité de l&apos;eau relevée par les
            surfeurs dans leurs fiches de session.
          </p>
          <p className="mt-1 text-xs text-[var(--mute)]">
            <ConditionsOrigin origin={origin} />
            {alertSpotsCount > 0 &&
              ` · ${alertSpotsCount} ${alertSpotsCount > 1 ? 'spots signalés' : 'spot signalé'} ces ${RECENT_ALERT_DAYS} derniers jours`}
          </p>
        </div>

        <Link
          href="/session/new"
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-[var(--coral)] px-5 py-3 text-sm font-extrabold text-[var(--on-accent)] shadow-sm transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--coral)]"
        >
          Remplir ma fiche de session
        </Link>
      </div>

      <HowItWorks />

      {featured && (
        <div className="mt-8 border-l-4 border-[var(--sea)] py-1 pl-4 text-sm">
          <p>
            <span className="font-bold">Meilleur spot en ce moment :</span>{' '}
            <Link href={`/spots/${featured.spot.id}`} className="font-bold text-[var(--sea)] underline">
              {featured.spot.name} ({featured.spot.city})
            </Link>
            , {featured.surfScore.score}/5. Houle de {formatDecimalFr(featured.conditions.waveHeightM)} m à{' '}
            {featured.conditions.wavePeriodS} s, vent {featured.surfScore.windOrientationLabel.toLowerCase()} à{' '}
            {featured.conditions.windKmh} km/h.
          </p>
        </div>
      )}

      <div id="spots" className="scroll-mt-4">
        <SpotsExplorer overviews={overviews} mapGeometry={mapGeometry} />
      </div>

      <p className="mt-6 text-xs text-[var(--mute)]">
        <strong className="text-[var(--foreground)]">Score sur 5</strong> : taille et période de la houle, force et
        direction du vent. <strong className="text-[var(--foreground)]">Eau sur 100</strong> : calculée à partir des
        fiches des 30 derniers jours (symptômes, déchets, produits, pluie). Il faut au moins 3 fiches pour noter un
        spot.
      </p>
    </section>
  );
}
