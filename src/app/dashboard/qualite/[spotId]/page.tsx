import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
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
    <div className="reveal-children space-y-8">
      <PageHeader back={{ href: '/dashboard', label: 'Données' }} kicker={`${spot.city} · preuve du score`} title={spot.name}>
        Peut-on faire confiance à ce score ? Les fiches utilisées, la règle de calcul et la météo sont toutes
        ci-dessous. Rejouez une anomalie pour voir comment le score réagit, puis consignez votre décision.
      </PageHeader>
      <TrustPanel spotId={spot.id} open />
      <p className="text-sm">
        <Link href={`/spots/${spot.id}`} className="text-[var(--sea)] underline">
          Voir les conditions du spot
        </Link>
      </p>
    </div>
  );
}
