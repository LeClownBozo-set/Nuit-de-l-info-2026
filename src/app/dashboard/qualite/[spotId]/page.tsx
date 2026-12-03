import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TrustPanel } from '@/components/trust/TrustPanel';
import { getSpot } from '@/lib/data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/dashboard/qualite/[spotId]'>) {
  const spot = await getSpot((await params).spotId);
  return { title: spot ? `Qualité de l'eau, ${spot.name}` : 'Spot inconnu' };
}

/** Score de qualité d'eau d'un spot avec sa preuve (défi BGH Data Detective), depuis le tableau de bord. */
export default async function SpotQualityPage({ params }: PageProps<'/dashboard/qualite/[spotId]'>) {
  const { spotId } = await params;
  const spot = await getSpot(spotId);
  if (!spot) notFound();
  return (
    <div className="space-y-4">
      <nav aria-label="Fil d'Ariane" className="text-sm">
        <Link href="/dashboard" className="text-[var(--sea)] underline">
          Données Surfrider
        </Link>{' '}
        › {spot.name}
      </nav>
      <header>
        <h1 className="text-3xl font-extrabold">
          {spot.name}, {spot.city}
        </h1>
        <p className="mt-1 max-w-3xl text-[var(--mute)]">
          Peut-on faire confiance à ce score ? Toutes les fiches utilisées, la règle de calcul et la météo sont visibles
          ci-dessous. Rejouez une anomalie pour voir comment le score réagit, puis consignez votre décision.
        </p>
      </header>
      <TrustPanel spotId={spot.id} open />
      <p className="text-sm">
        <Link href={`/spots/${spot.id}`} className="text-[var(--sea)] underline">
          Voir les conditions du spot
        </Link>
      </p>
    </div>
  );
}
