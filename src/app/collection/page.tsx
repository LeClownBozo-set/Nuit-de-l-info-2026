import Link from 'next/link';
import { CollectionClient } from '@/components/casino/CollectionClient';
import { SoundToggle } from '@/components/casino/SoundToggle';
import { HEADER_PRIMARY, PageHeader } from '@/components/PageHeader';
import { SpotOdds } from '@/components/casino/SpotOdds';
import { listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ma collection' };

export default async function CollectionPage({ searchParams }: PageProps<'/collection'>) {
  const [{ spot: requestedSpotId }, spots] = await Promise.all([searchParams, listSpots()]);
  const todayKey = new Date().toISOString().slice(0, 10);
  const activeSpot = spots.find((s) => s.id === requestedSpotId) ?? spots[0];

  return (
    <div className="space-y-10">
      <PageHeader
        kicker="Jetons, cartes et cotes"
        title="Ma collection"
        actions={
          <>
            <SoundToggle />
            <Link href="/session/new" className={HEADER_PRIMARY}>
              Remplir une fiche
            </Link>
          </>
        }
      >
        Chaque fiche de session rapporte des jetons, davantage hors saison. Les jetons ouvrent des paquets de cartes :
        18 faits sur les spots, la faune et la pollution, tous sourcés. Aucun argent réel.
      </PageHeader>
      <CollectionClient spots={spots} todayKey={todayKey} />

      {activeSpot && (
        <section aria-labelledby="croupier-preview-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="croupier-preview-heading" className="text-2xl font-extrabold">
                Cotes par spot
              </h2>
              <p className="mt-1 text-sm text-[var(--mute)]">
                Choisissez un spot pour voir ses cotes du moment.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="navigation" aria-label="Choisir un spot">
              {spots.map((spot) => {
                const isSelected = spot.id === activeSpot.id;
                return (
                  <Link
                    key={spot.id}
                    href={`/collection?spot=${encodeURIComponent(spot.id)}#croupier-preview-heading`}
                    className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      isSelected
                        ? 'border-[var(--sea)] bg-[var(--sea)] text-[var(--on-accent)]'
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
