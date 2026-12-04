import Link from 'next/link';
import { HEADER_PRIMARY, HEADER_SECONDARY, PageHeader } from '@/components/PageHeader';
import { SessionHistoryClient } from '@/components/session/SessionHistoryClient';
import { listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Mes sessions',
  description: 'Historique personnel, temps d’exposition cumulé et spots les plus fréquentés.',
};

export default async function HistoryPage() {
  const spots = await listSpots();
  return (
    <div className="reveal-children space-y-8">
      <PageHeader
        kicker="Carnet de sessions"
        title="Mes sessions"
        actions={
          <>
            <Link href="/session/new" className={HEADER_PRIMARY}>
              Nouvelle fiche
            </Link>
            <Link href="/collection" className={HEADER_SECONDARY}>
              Ma collection
            </Link>
          </>
        }
      >
        Votre temps passé dans l’eau, vos spots et ce que vous avez observé.
      </PageHeader>
      <SessionHistoryClient spots={spots} />
    </div>
  );
}
