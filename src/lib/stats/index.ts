import type { Conditions, Crowd, CountItem, SpotStats, SurfSession } from '../types';

/**
 * Statistiques d'un spot (périmètre personne 4).
 * Version socle volontairement simple : la personne 4 la remplace par la règle documentée
 * du score de qualité d'eau (waterQuality.ts) et la détection d'anomalies.
 */

export const MIN_SESSIONS_FOR_SCORE = 3;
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

export const SOCLE_RULE =
  "Score provisoire : 100 − 3 points par déchet signalé − 10 points par symptôme signalé − 1 point par mm de pluie sur 24 h, borné entre 0 et 100. Moins de 3 fiches : données insuffisantes.";

export function computeSpotStats(
  spotId: string,
  sessions: SurfSession[],
  conditions: Conditions | null,
  now = new Date(),
): SpotStats {
  const sorted = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const waste = sorted.reduce((sum, s) => sum + s.waste.reduce((w, o) => w + o.count, 0), 0);
  const symptoms = sorted.reduce((sum, s) => sum + s.symptoms.length, 0);
  const rain = conditions?.rainMm24h ?? 0;
  const enough = sorted.length >= MIN_SESSIONS_FOR_SCORE;
  const raw = 100 - waste * 3 - symptoms * 10 - rain;
  return {
    spotId,
    sessionsCount: sorted.length,
    lastReportAt: sorted[0]?.createdAt ?? null,
    waterQualityScore: enough ? Math.max(0, Math.min(100, Math.round(raw))) : null,
    avgCrowd: averageCrowd(sorted),
    topProducts: countBy(sorted.flatMap((s) => s.products)).slice(0, 5),
    topWaste: countBy(sorted.flatMap((s) => s.waste.map((w) => w.type))).slice(0, 5),
    provenance: { sessionIds: sorted.map((s) => s.id), rule: SOCLE_RULE, computedAt: now.toISOString() },
  };
}
