import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { SpotOdds } from '@/components/casino/SpotOdds';
import { SpotGearLink } from '@/components/product/SpotGearLink';
import { HourlyForecastChart } from '@/components/spots/HourlyForecastChart';
import { ConditionsOrigin, SurfScoreBadge } from '@/components/spots/SpotBadges';
import { SpotConditionsGrid } from '@/components/spots/SpotConditionsGrid';
import { SpotReportsSection } from '@/components/spots/SpotReportsSection';
import { SpotWaterSection } from '@/components/spots/SpotWaterSection';
import {
  classifyWaterQuality,
  computeSurfScore,
  fetchSpotForecast,
  formatFrenchHour,
  getSpotWebcam,
  getTideStatus,
  summarizeSpotReports,
} from '@/lib/conditions';
import { getSpot, listSessions } from '@/lib/data';
import { computeSpotStats } from '@/lib/stats';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/spots/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const spot = await getSpot(id);
  if (!spot) return { title: 'Spot introuvable' };
  return {
    title: `${spot.name}, ${spot.city}`,
    description: `Houle, vent, marée, webcam et qualité de l'eau à ${spot.name} (${spot.city}).`,
  };
}

function SpotOddsLoading() {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--foam)] p-5 text-sm text-[var(--mute)]">
      Chargement des cotes du spot…
    </div>
  );
}

export default async function SpotPage({ params }: PageProps<'/spots/[id]'>) {
  const { id } = await params;
  const spot = await getSpot(id);
  if (!spot) notFound();

  const now = new Date();
  const [forecast, sessions] = await Promise.all([
    fetchSpotForecast(spot, now),
    listSessions({ spotId: spot.id }),
  ]);

  const { conditions, hourly } = forecast;
  const stats = computeSpotStats(spot.id, sessions, conditions, now);
  const surfScore = computeSurfScore(conditions);
  const tideStatus = getTideStatus(conditions.tide, now);
  const waterBadge = classifyWaterQuality(stats.waterQualityScore);
  const alerts = summarizeSpotReports(sessions, now, 5);
  const webcam = getSpotWebcam(spot);
  const debriefHref = `/session/new?spot=${encodeURIComponent(spot.id)}`;

  return (
    <div className="space-y-6">
      <nav aria-label="Fil d'Ariane" className="text-sm">
        <Link href="/" className="font-semibold text-[var(--sea)] hover:underline">
          Tous les spots
        </Link>
      </nav>

      <header className="rounded-2xl border border-[var(--line)] bg-[var(--foam)] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">{spot.name}</h1>
            <p className="mt-1 text-base font-medium text-[var(--mute)]">{spot.city}</p>
          </div>
          <SurfScoreBadge surfScore={surfScore} size="lg" />
        </div>

        <p className="mt-3 text-sm font-medium">{surfScore.summary}</p>
        <p className="mt-1 text-sm text-[var(--mute)]">{surfScore.factors.map((f, i) => (i === 0 ? f : f.charAt(0).toLowerCase() + f.slice(1))).join(', ')}.</p>
        <p className="mt-1 text-xs text-[var(--mute)]">
          <ConditionsOrigin origin={conditions.origin} />, relevé de {formatFrenchHour(conditions.at)}.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Link
            href={debriefHref}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-[var(--coral)] px-5 py-3 text-center text-base font-extrabold text-white shadow-sm transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--coral)] sm:flex-initial"
          >
            Remplir ma fiche de session
          </Link>

          {webcam && (
            <a
              href={webcam.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3 text-sm font-bold transition hover:border-[var(--sea)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sea)]"
            >
              <span>{webcam.label}</span>
              <span className="text-xs font-normal text-[var(--mute)]">({webcam.provider} ↗)</span>
            </a>
          )}
        </div>
      </header>

      <SpotConditionsGrid conditions={conditions} surfScore={surfScore} tideStatus={tideStatus} />

      <HourlyForecastChart hourly={hourly} />

      <SpotWaterSection
        spotId={spot.id}
        stats={stats}
        waterBadge={waterBadge}
        rainMm24h={conditions.rainMm24h}
      />

      <SpotReportsSection spotId={spot.id} alerts={alerts} stats={stats} />

      {/* Emplacement Casino (personne 6) */}
      <Suspense fallback={<SpotOddsLoading />}>
        <SpotOdds spotId={spot.id} />
      </Suspense>

      {/* Emplacement Équipement et protection du milieu (personne 8) */}
      <section aria-label="Équipement recommandé pour ce spot">
        <SpotGearLink spotId={spot.id} />
      </section>
    </div>
  );
}
