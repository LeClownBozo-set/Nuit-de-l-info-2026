import type { Conditions, Spot, SurfSession } from '../types';
import { applyCorrections, detectAnomalies } from './anomalies';
import { computeWaterQuality } from './waterQuality';

/**
 * Classement des spots par qualité d'eau, pour le tableau de bord : où Surfrider doit regarder en premier.
 * Même calcul que le panneau « Vérifier ce chiffre » (fiches corrigées, règle de waterQuality.ts).
 */

export interface SpotQualityRow {
  spotId: string;
  name: string;
  city: string;
  score: number | null;
  usedCount: number;
  /** Doublons et relevés incohérents trouvés dans les fiches du spot. */
  anomaliesCount: number;
  lastReportAt: string | null;
}

function groupBySpot(sessions: SurfSession[]): Map<string, SurfSession[]> {
  const bySpot = new Map<string, SurfSession[]>();
  for (const s of sessions) bySpot.set(s.spotId, [...(bySpot.get(s.spotId) ?? []), s]);
  return bySpot;
}

/**
 * Spots qui ont assez de fiches fiables pour recevoir un score : les seuls pour lesquels la météo
 * change le résultat. Évite d'interroger la météo pour les spots en « données insuffisantes » (GreenSkill).
 */
export function scoreableSpotIds(spots: Spot[], sessions: SurfSession[], now: Date): string[] {
  const bySpot = groupBySpot(sessions);
  return spots
    .filter((spot) => {
      const own = bySpot.get(spot.id) ?? [];
      const reliable = applyCorrections(own, detectAnomalies(own, null, now));
      return computeWaterQuality(reliable, null, now).score !== null;
    })
    .map((spot) => spot.id);
}

export function spotQualityRows(
  spots: Spot[],
  sessions: SurfSession[],
  conditions: Map<string, Conditions | null>,
  now: Date,
): SpotQualityRow[] {
  const bySpot = groupBySpot(sessions);
  const rows = spots.map((spot) => {
    const own = bySpot.get(spot.id) ?? [];
    const spotConditions = conditions.get(spot.id) ?? null;
    const anomalies = detectAnomalies(own, spotConditions, now).filter((a) => a.kind !== 'missing-weather');
    const quality = computeWaterQuality(applyCorrections(own, anomalies), spotConditions, now);
    const latest = own.reduce<string | null>((max, s) => (max === null || s.createdAt > max ? s.createdAt : max), null);
    return {
      spotId: spot.id,
      name: spot.name,
      city: spot.city,
      score: quality.score,
      usedCount: quality.usedSessions.length,
      anomaliesCount: anomalies.length,
      lastReportAt: latest,
    };
  });
  // Les scores les plus bas d'abord, puis les spots sans score.
  return rows.sort((a, b) => (a.score ?? Infinity) - (b.score ?? Infinity) || a.name.localeCompare(b.name, 'fr'));
}

export function qualityHeadline(rows: SpotQualityRow[]): string {
  const scored = rows.filter((r) => r.score !== null);
  if (scored.length === 0) return "Pas encore assez de fiches pour noter la qualité de l'eau";
  const worst = scored[0];
  const missing = rows.length - scored.length;
  let suffix = '';
  if (missing === 1) suffix = ' ; 1 spot sans assez de fiches';
  else if (missing > 1) suffix = ` ; ${missing} spots sans assez de fiches`;
  return `${worst.name} (${worst.city}) a l'eau la plus dégradée : ${worst.score}/100${suffix}`;
}
