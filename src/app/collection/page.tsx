import Link from 'next/link';
import { CollectionClient } from '@/components/casino/CollectionClient';
import { SpotOdds } from '@/components/casino/SpotOdds';
import { listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Collection & Casino' };

export default async function CollectionPage({ searchParams }: PageProps<'/collection'>) {
  const [{ spot: requestedSpotId }, spots] = await Promise.all([searchParams, listSpots()]);
  const todayKey = new Date().toISOString().slice(0, 10);
  const activeSpot = spots.find((s) => s.id === requestedSpotId) ?? spots[0];

  return (
    <div className="space-y-10">
      <CollectionClient spots={spots} todayKey={todayKey} />

      {activeSpot && (
        <section aria-labelledby="croupier-preview-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="croupier-preview-heading" className="text-2xl font-extrabold">
                Table des cotes &amp; Croupier IA par spot
              </h2>
              <p className="mt-1 text-sm text-[var(--mute)]">
                Choisissez un spot pour consulter ses cotes en direct et défier le croupier.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="navigation" aria-label="Choisir un spot pour la table du croupier">
              {spots.map((spot) => {
                const isSelected = spot.id === activeSpot.id;
                return (
                  <Link
                    key={spot.id}
                    href={`/collection?spot=${encodeURIComponent(spot.id)}#croupier-preview-heading`}
                    className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      isSelected
                        ? 'border-[var(--sea)] bg-[var(--sea)] text-white'
                        : 'border-[var(--line)] bg-[var(--background)] hover:border-[var(--sea)]'
                    }`}
                  >
                    {spot.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <SpotOdds spotId={activeSpot.id} />
        </section>
      )}
    </div>
  );
}
