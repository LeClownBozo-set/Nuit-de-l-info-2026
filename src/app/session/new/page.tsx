import Link from 'next/link';
import { HEADER_SECONDARY, PageHeader } from '@/components/PageHeader';
import { SessionWizard } from '@/components/session/SessionWizard';
import { listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Fiche de session',
  description: 'Remplacez la fiche papier Surfrider en moins de 30 secondes après votre session.',
};

export default async function NewSessionPage({ searchParams }: PageProps<'/session/new'>) {
  const [spots, params] = await Promise.all([listSpots(), searchParams]);
  const rawSpot = params.spot;
  const initialSpotId = typeof rawSpot === 'string' ? rawSpot : undefined;

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="En sortant de l’eau"
        title="Fiche de session"
        actions={
          <Link href="/session/history" className={HEADER_SECONDARY}>
            Mes sessions
          </Link>
        }
      >
        Quatre écrans, une trentaine de secondes. Vos réponses remplacent la fiche papier et partent chez Surfrider.
      </PageHeader>
      <SessionWizard spots={spots} initialSpotId={initialSpotId} serverNowIso={new Date().toISOString()} />
    </div>
  );
}
