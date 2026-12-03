import { computeSpotStats } from '../stats';
import type { Conditions, Spot, SpotStats, SurfSession } from '../types';
import { summarizeSpotReports, type SpotAlertSummary } from './reports';
import { classifyWaterQuality, computeSurfScore } from './scoring';
import { getTideStatus } from './tide';
import type { SurfScore, TideStatus, WaterQualityBadge } from './types';

export type SpotSortKey = 'surf' | 'water' | 'north-south';

export interface SpotOverview {
  spot: Spot;
  conditions: Conditions;
  stats: SpotStats;
  surfScore: SurfScore;
  tideStatus: TideStatus;
  waterBadge: WaterQualityBadge;
  alerts: SpotAlertSummary;
}

function groupSessionsBySpot(sessions: readonly SurfSession[]): Map<string, SurfSession[]> {
  const map = new Map<string, SurfSession[]>();
  for (const session of sessions) {
    const list = map.get(session.spotId);
    if (list) {
      list.push(session);
    } else {
      map.set(session.spotId, [session]);
    }
  }
  return map;
}

/**
 * Construit le résumé pré-session de chaque spot à partir des données chargées en lot
 * (un seul `listSessions()` et un seul appel groupé Open-Meteo).
 */
export function buildSpotsOverview(
  spots: readonly Spot[],
  sessions: readonly SurfSession[],
  conditionsBySpot: ReadonlyMap<string, Conditions>,
  now = new Date(),
): SpotOverview[] {
  const sessionsBySpot = groupSessionsBySpot(sessions);
  const result: SpotOverview[] = [];

  for (const spot of spots) {
    const conditions = conditionsBySpot.get(spot.id);
    if (!conditions) continue;
    const spotSessions = sessionsBySpot.get(spot.id) ?? [];
    const stats = computeSpotStats(spot.id, spotSessions, conditions, now);

    result.push({
      spot,
      conditions,
      stats,
      surfScore: computeSurfScore(conditions),
      tideStatus: getTideStatus(conditions.tide, now),
      waterBadge: classifyWaterQuality(stats.waterQualityScore),
      alerts: summarizeSpotReports(spotSessions, now, 3),
    });
  }

  return result;
}

function normalizeQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '');
}

function compareBySurf(a: SpotOverview, b: SpotOverview): number {
  return (
    b.surfScore.score - a.surfScore.score ||
    b.conditions.waveHeightM - a.conditions.waveHeightM ||
    a.spot.name.localeCompare(b.spot.name, 'fr')
  );
}

function compareByWater(a: SpotOverview, b: SpotOverview): number {
  const scoreA = a.stats.waterQualityScore ?? -1;
  const scoreB = b.stats.waterQualityScore ?? -1;
  return scoreB - scoreA || compareBySurf(a, b);
}

function compareNorthSouth(a: SpotOverview, b: SpotOverview): number {
  return b.spot.lat - a.spot.lat;
}

/** Filtre (nom ou ville, sans accent) puis trie les spots selon le critère choisi. */
export function filterAndSortSpots(
  items: readonly SpotOverview[],
  query: string,
  sortBy: SpotSortKey,
): SpotOverview[] {
  const needle = normalizeQuery(query);
  const filtered = needle
    ? items.filter((item) => {
        const hay = normalizeQuery(`${item.spot.name} ${item.spot.city}`);
        return hay.includes(needle);
      })
    : [...items];

  const comparators: Record<SpotSortKey, (a: SpotOverview, b: SpotOverview) => number> = {
    surf: compareBySurf,
    water: compareByWater,
    'north-south': compareNorthSouth,
  };

  return filtered.sort(comparators[sortBy]);
}

/** Sélectionne le meilleur spot du moment (score surf d'abord, puis qualité d'eau). */
export function pickFeaturedSpot(items: readonly SpotOverview[]): SpotOverview | null {
  if (items.length === 0) return null;
  const sorted = [...items].sort(
    (a, b) =>
      b.surfScore.score - a.surfScore.score ||
      (b.stats.waterQualityScore ?? 0) - (a.stats.waterQualityScore ?? 0) ||
      b.conditions.waveHeightM - a.conditions.waveHeightM,
  );
  return sorted[0] ?? null;
}
