import { generateCroupierAdvice } from '@/lib/casino/croupier';
import { computeSpotOdds } from '@/lib/casino/odds';
import { getConditions, getSpot, getSpotStats, listSessions } from '@/lib/data';
import { SpotOddsClient } from './SpotOddsClient';

interface SpotOddsProps {
  spotId: string;
}

/**
 * Cotes du spot calculées puis commentées par le croupier IA côté serveur (périmètre personne 6).
 */
export async function SpotOdds({ spotId }: Readonly<SpotOddsProps>) {
  const spot = await getSpot(spotId);
  if (!spot) {
    return null;
  }

  const [conditions, stats, recentSessions] = await Promise.all([
    getConditions(spotId),
    getSpotStats(spotId),
    listSessions({ spotId }),
  ]);

  const now = new Date();
  const odds = computeSpotOdds(spot.id, conditions ?? null, stats, recentSessions, now);
  const deal = await generateCroupierAdvice(spot, odds, { now });

  return <SpotOddsClient initialDeal={deal} latestSpotSession={recentSessions[0] ?? null} />;
}
