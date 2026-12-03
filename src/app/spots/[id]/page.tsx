import { notFound } from 'next/navigation';
import { Placeholder } from '@/components/Placeholder';
import { getSpot } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function SpotPage({ params }: PageProps<'/spots/[id]'>) {
  const { id } = await params;
  const spot = await getSpot(id);
  if (!spot) notFound();
  return <Placeholder title={`${spot.name}, ${spot.city}`} owner="personne 2 : conditions du spot" />;
}
