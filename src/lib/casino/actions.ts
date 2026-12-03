'use server';

import { getConditions, getSpot, getSpotStats, listSessions } from '../data';
import { generateCroupierAdvice, type CroupierDeal } from './croupier';
import { computeSpotOdds } from './odds';

/**
 * Action serveur pour demander une nouvelle donne au croupier IA sans exposer la clé Gemini.
 */
export async function dealCroupierHandAction(spotId: string): Promise<CroupierDeal | null> {
  const spot = await getSpot(spotId);
  if (!spot) return null;

  const [conditions, stats, recentSessions] = await Promise.all([
    getConditions(spotId),
    getSpotStats(spotId),
    listSessions({ spotId }),
  ]);

  const now = new Date();
  const odds = computeSpotOdds(spot.id, conditions ?? null, stats, recentSessions, now);
  return generateCroupierAdvice(spot, odds, { now });
}
