import Link from 'next/link';
import { OceanBand } from '@/components/ocean';
import { HowItWorks } from '@/components/spots/HowItWorks';
import { ConditionsOrigin, formatDecimalFr } from '@/components/spots/SpotBadges';
import { SpotsExplorer } from '@/components/spots/SpotsExplorer';
import {
  buildCoastMapGeometry,
  buildSpotsOverview,
  fetchConditionsForSpots,
  formatFrenchHour,
  pickFeaturedSpot,
  RECENT_ALERT_DAYS,
} from '@/lib/conditions';
import { listSessions, listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';

const BULLETIN_DATE = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Paris',
});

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
    <div className="reveal-children space-y-10">
      <OceanBand>
        <header>
          <p className="font-display text-xs tracking-wide text-[var(--mute)] uppercase">
            Bulletin du {BULLETIN_DATE.format(now)}
            {featured && <> · relevé de {formatFrenchHour(featured.conditions.at)}</>}
          </p>
          <div className="mt-3 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-4xl font-extrabold sm:text-5xl">Où surfer aujourd&apos;hui ?</h1>
              <p className="mt-2 max-w-xl text-[var(--mute)]">
                Houle, vent et marée des spots de la côte atlantique, avec la qualité de l&apos;eau relevée par les
                surfeurs dans leurs fiches de session.
              </p>
            </div>
            <Link
              href="/session/new"
              className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-[var(--coral)] px-5 py-3 text-sm font-bold text-[var(--on-accent)] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--coral)]"
            >
              Remplir ma fiche de session
            </Link>
          </div>

          {featured && (
            <Link
              href={`/spots/${featured.spot.id}`}
              className="group mt-8 flex flex-wrap items-end gap-x-8 gap-y-3 border-t border-[var(--line)] pt-5"
            >
              <div>
                <p className="font-display text-xs tracking-wide text-[var(--mute)] uppercase">À la une</p>
                <p className="font-head text-2xl font-bold group-hover:text-[var(--sea)] group-hover:underline">
                  {featured.spot.name}
                  <span className="ml-2 text-base font-normal text-[var(--mute)]">{featured.spot.city}</span>
                </p>
              </div>
              <dl className="flex flex-wrap gap-x-8 gap-y-2 font-display">
                <div>
                  <dt className="text-xs text-[var(--mute)]">score</dt>
                  <dd className="text-3xl font-bold text-[var(--sea)]">{featured.surfScore.score}/5</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--mute)]">houle</dt>
                  <dd className="text-3xl font-bold">
                    {formatDecimalFr(featured.conditions.waveHeightM)} m · {featured.conditions.wavePeriodS} s
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--mute)]">vent</dt>
                  <dd className="text-3xl font-bold">
                    {featured.conditions.windKmh} km/h{' '}
                    <span className="text-base font-normal">{featured.surfScore.windOrientationLabel.toLowerCase()}</span>
                  </dd>
                </div>
              </dl>
            </Link>
          )}
        </header>
      </OceanBand>

      <section aria-labelledby="bulletin-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="bulletin-heading" className="text-2xl font-extrabold">
            Tous les spots
          </h2>
          <p className="text-xs text-[var(--mute)]">
            <ConditionsOrigin origin={origin} />
            {alertSpotsCount > 0 &&
              ` · ${alertSpotsCount} ${alertSpotsCount > 1 ? 'spots signalés' : 'spot signalé'} ces ${RECENT_ALERT_DAYS} derniers jours`}
          </p>
        </div>

        <div id="spots" className="scroll-mt-20">
          <SpotsExplorer overviews={overviews} mapGeometry={mapGeometry}>
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold">Comment ça marche</h2>
                <HowItWorks />
              </div>
              <p className="text-xs text-[var(--mute)]">
                <strong className="text-[var(--foreground)]">Score sur 5</strong> : taille et période de la houle,
                force et direction du vent. <strong className="text-[var(--foreground)]">Eau sur 100</strong> :
                calculée à partir des fiches des 30 derniers jours (symptômes, déchets, produits, pluie). Il faut au
                moins 3 fiches pour noter un spot.
              </p>
            </div>
          </SpotsExplorer>
        </div>
      </section>
    </div>
  );
}
