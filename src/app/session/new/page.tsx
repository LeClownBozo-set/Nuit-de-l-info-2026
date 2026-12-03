import { SessionWizard } from '@/components/session/SessionWizard';
import { listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Débrief de session',
  description: 'Remplacez la fiche papier Surfrider en moins de 30 secondes après votre session.',
};

export default async function NewSessionPage({ searchParams }: PageProps<'/session/new'>) {
  const [spots, params] = await Promise.all([listSpots(), searchParams]);
  const rawSpot = params.spot;
  const initialSpotId = typeof rawSpot === 'string' ? rawSpot : undefined;

  return (
    <SessionWizard
      spots={spots}
      initialSpotId={initialSpotId}
      serverNowIso={new Date().toISOString()}
    />
  );
}
