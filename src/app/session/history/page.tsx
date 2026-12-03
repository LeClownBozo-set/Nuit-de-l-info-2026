import { SessionHistoryClient } from '@/components/session/SessionHistoryClient';
import { listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Mes sessions',
  description: 'Historique personnel, temps d’exposition cumulé et spots les plus fréquentés.',
};

export default async function HistoryPage() {
  const spots = await listSpots();
  return <SessionHistoryClient spots={spots} />;
}
