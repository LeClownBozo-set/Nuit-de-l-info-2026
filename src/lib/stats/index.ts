import type { Conditions, Crowd, CountItem, SpotStats, SurfSession } from '../types';
import { applyCorrections, detectAnomalies } from './anomalies';
import { computeWaterQuality, WATER_QUALITY_RULE } from './waterQuality';

/**
 * Statistiques d'un spot (périmètre personne 4).
 * Le score de qualité d'eau suit la règle documentée de waterQuality.ts,
 * calculée sur les fiches débarrassées des doublons et des relevés incohérents (anomalies.ts).
 */

export { MIN_SESSIONS_FOR_SCORE } from './waterQuality';
const EMPTY_CROWD: Crowd = { bathers: 0, practitioners: 0, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 };

export function countBy<T extends string>(values: T[]): CountItem<T>[] {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}

export function averageCrowd(sessions: SurfSession[]): Crowd {
  if (sessions.length === 0) return { ...EMPTY_CROWD };
  const total = sessions.reduce<Crowd>(
    (acc, s) => ({
      bathers: acc.bathers + s.crowd.bathers,
      practitioners: acc.practitioners + s.crowd.practitioners,
      fishingBoats: acc.fishingBoats + s.crowd.fishingBoats,
      leisureBoats: acc.leisureBoats + s.crowd.leisureBoats,
      sailBoats: acc.sailBoats + s.crowd.sailBoats,
    }),
    { ...EMPTY_CROWD },
  );
  const n = sessions.length;
  return {
    bathers: Math.round(total.bathers / n),
    practitioners: Math.round(total.practitioners / n),
    fishingBoats: Math.round(total.fishingBoats / n),
    leisureBoats: Math.round(total.leisureBoats / n),
    sailBoats: Math.round(total.sailBoats / n),
  };
}

export function computeSpotStats(
  spotId: string,
  sessions: SurfSession[],
  conditions: Conditions | null,
  now = new Date(),
): SpotStats {
  const sorted = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reliable = applyCorrections(sorted, detectAnomalies(sorted, conditions, now));
  const quality = computeWaterQuality(reliable, conditions, now);
  return {
    spotId,
    sessionsCount: sorted.length,
    lastReportAt: sorted[0]?.createdAt ?? null,
    waterQualityScore: quality.score,
    avgCrowd: averageCrowd(sorted),
    topProducts: countBy(sorted.flatMap((s) => s.products)).slice(0, 5),
    topWaste: countBy(sorted.flatMap((s) => s.waste.map((w) => w.type))).slice(0, 5),
    provenance: {
      sessionIds: quality.usedSessions.map((s) => s.id),
      rule: WATER_QUALITY_RULE,
      computedAt: now.toISOString(),
    },
  };
}
