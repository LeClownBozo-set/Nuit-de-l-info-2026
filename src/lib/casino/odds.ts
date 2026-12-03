import type { Conditions, SpotStats, SurfSession } from '../types';

export interface OddsEstimate {
  /** Probabilité entre 0.05 et 0.95. */
  probability: number;
  /** Pourcentage entier 5..95. */
  percent: number;
  /** Cote décimale européenne (1 / probability, arrondie à 2 décimales). */
  decimalOdds: number;
  /** Cote fractionnelle lisible (ex. "3:2", "1:4"). */
  fractionalOdds: string;
  /** Appréciation courte en français. */
  ratingLabel: string;
  /** Facteurs pris en compte dans le calcul. */
  factors: string[];
}

export interface SpotOddsResult {
  spotId: string;
  computedAt: string;
  goodWaves: OddsEstimate;
  healthRisk: OddsEstimate;
  /** Résumé global ("Tapis conseillé", "Table disputée", "Prudence au tapis"). */
  tableVerdict: string;
}

const MIN_PROB = 0.05;
const MAX_PROB = 0.95;
const MS_PER_DAY = 86_400_000;

export function clampProbability(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(MIN_PROB, Math.min(MAX_PROB, Math.round(value * 1000) / 1000));
}

export function probabilityToDecimalOdds(probability: number): number {
  const safe = clampProbability(probability);
  return Math.round((1 / safe) * 100) / 100;
}

const FRACTION_CANDIDATES: readonly [number, number][] = [
  [1, 10],
  [1, 5],
  [1, 4],
  [1, 3],
  [2, 5],
  [1, 2],
  [3, 5],
  [2, 3],
  [4, 5],
  [1, 1],
  [5, 4],
  [3, 2],
  [2, 1],
  [5, 2],
  [3, 1],
  [4, 1],
  [5, 1],
  [8, 1],
  [10, 1],
  [15, 1],
  [19, 1],
];

export function probabilityToFractionalOdds(probability: number): string {
  const safe = clampProbability(probability);
  const targetRatio = (1 - safe) / safe;
  let best = FRACTION_CANDIDATES[0];
  let bestDiff = Math.abs(best[0] / best[1] - targetRatio);

  for (const candidate of FRACTION_CANDIDATES) {
    const diff = Math.abs(candidate[0] / candidate[1] - targetRatio);
    if (diff < bestDiff) {
      best = candidate;
      bestDiff = diff;
    }
  }
  return `${best[0]}:${best[1]}`;
}

export function angularDifferenceDeg(a: number, b: number): number {
  const diff = Math.abs(((a - b) % 360) + 360) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function buildEstimate(probability: number, ratingLabel: string, factors: string[]): OddsEstimate {
  const clamped = clampProbability(probability);
  return {
    probability: clamped,
    percent: Math.round(clamped * 100),
    decimalOdds: probabilityToDecimalOdds(clamped),
    fractionalOdds: probabilityToFractionalOdds(clamped),
    ratingLabel,
    factors,
  };
}

function waveRatingLabel(prob: number): string {
  if (prob >= 0.72) return 'Conditions idéales';
  if (prob >= 0.5) return 'Session jouable';
  if (prob >= 0.3) return 'Conditions capricieuses';
  return 'Mer peu propice';
}

function healthRatingLabel(prob: number): string {
  if (prob >= 0.65) return 'Risque sanitaire élevé';
  if (prob >= 0.38) return 'Vigilance modérée';
  if (prob >= 0.18) return 'Risque faible';
  return 'Eau très saine';
}

function scoreWaveHeight(heightM: number): { delta: number; note: string } {
  if (heightM < 0.4) return { delta: -0.25, note: `Houle très faible (${heightM.toFixed(1)} m)` };
  if (heightM < 0.8) return { delta: 0.02, note: `Petite houle (${heightM.toFixed(1)} m)` };
  if (heightM <= 2.1) return { delta: 0.22, note: `Houle solide (${heightM.toFixed(1)} m)` };
  if (heightM <= 2.8) return { delta: 0.1, note: `Grosse houle (${heightM.toFixed(1)} m)` };
  return { delta: -0.1, note: `Houle massive et exigeante (${heightM.toFixed(1)} m)` };
}

function scoreWavePeriod(periodS: number): { delta: number; note: string } {
  if (periodS >= 12) return { delta: 0.18, note: `Longue période propre (${periodS} s)` };
  if (periodS >= 9) return { delta: 0.08, note: `Période correcte (${periodS} s)` };
  return { delta: -0.12, note: `Période courte / clapot (${periodS} s)` };
}

function scoreWind(conditions: Conditions): { delta: number; note: string } {
  const { windKmh, windDirDeg, waveDirDeg } = conditions;
  if (windKmh <= 10) {
    return { delta: 0.14, note: `Vent faible / glassy (${windKmh} km/h)` };
  }
  const angle = angularDifferenceDeg(waveDirDeg, windDirDeg);
  if (angle >= 120) {
    const bonus = windKmh <= 25 ? 0.12 : 0.04;
    return { delta: bonus, note: `Vent offshore favorable (${windKmh} km/h)` };
  }
  if (angle <= 65 && windKmh > 18) {
    return { delta: -0.18, note: `Vent onshore soutenu (${windKmh} km/h)` };
  }
  if (windKmh > 30) {
    return { delta: -0.14, note: `Vent fort (${windKmh} km/h)` };
  }
  return { delta: -0.02, note: `Vent modéré de travers (${windKmh} km/h)` };
}

function scoreTide(conditions: Conditions, now: Date): { delta: number; note: string } | null {
  if (!conditions.tide) return null;
  const highMs = Date.parse(conditions.tide.nextHigh);
  const lowMs = Date.parse(conditions.tide.nextLow);
  const nowMs = now.getTime();
  if (!Number.isFinite(highMs) || !Number.isFinite(lowMs)) return null;

  const hoursToHigh = (highMs - nowMs) / 3_600_000;
  const hoursToLow = (lowMs - nowMs) / 3_600_000;
  if (hoursToHigh > 0.5 && hoursToHigh <= 4.5 && (hoursToLow < 0 || hoursToHigh < hoursToLow)) {
    return { delta: 0.06, note: 'Marée montante porteuse' };
  }
  if (Math.abs(hoursToLow) <= 0.75 || Math.abs(hoursToHigh) <= 0.75) {
    return { delta: -0.04, note: 'Étale de marée proche' };
  }
  return { delta: 0.02, note: 'Coefficient de marée neutre' };
}

/**
 * Calcule P(bonnes vagues) à partir de la houle, de la période, du vent et de la marée.
 */
export function computeWaveOdds(conditions: Conditions | null, now = new Date()): OddsEstimate {
  if (!conditions) {
    return buildEstimate(0.4, 'Conditions indisponibles', ['Aucune donnée météo reçue, cote prudente par défaut']);
  }

  const height = scoreWaveHeight(conditions.waveHeightM);
  const period = scoreWavePeriod(conditions.wavePeriodS);
  const wind = scoreWind(conditions);
  const tide = scoreTide(conditions, now);

  const factors = [height.note, period.note, wind.note];
  let prob = 0.45 + height.delta + period.delta + wind.delta;

  if (tide) {
    prob += tide.delta;
    factors.push(tide.note);
  }

  return buildEstimate(prob, waveRatingLabel(clampProbability(prob)), factors);
}

function scoreRain(rainMm24h: number | null): { delta: number; note: string } {
  if (rainMm24h === null) {
    return { delta: 0.1, note: 'Pluie 24 h manquante (prudence appliquée)' };
  }
  if (rainMm24h <= 0.5) {
    return { delta: 0, note: 'Temps sec sur les dernières 24 h (0 mm)' };
  }
  if (rainMm24h <= 5) {
    return { delta: 0.08, note: `Pluie légère sur 24 h (${rainMm24h.toFixed(1)} mm)` };
  }
  if (rainMm24h <= 15) {
    return { delta: 0.2, note: `Pluie modérée sur 24 h (${rainMm24h.toFixed(1)} mm, ruissellement)` };
  }
  return { delta: 0.35, note: `Forte pluie sur 24 h (${rainMm24h.toFixed(1)} mm, risque de lessivage)` };
}

function scoreWaterQuality(stats: SpotStats | null): { delta: number; note: string } {
  if (!stats || stats.waterQualityScore === null) {
    return { delta: 0.1, note: "Score de qualité d'eau insuffisant (< 3 fiches)" };
  }
  const score = stats.waterQualityScore;
  const delta = ((100 - score) / 100) * 0.45;
  return { delta, note: `Score qualité d'eau Surfrider : ${score}/100` };
}

function scoreRecentSymptomsAndWaste(
  recentSessions: readonly SurfSession[],
  now: Date,
): { delta: number; notes: string[] } {
  const cutoffMs = now.getTime() - 14 * MS_PER_DAY;
  const recent = recentSessions.filter((s) => {
    const t = Date.parse(s.createdAt);
    return Number.isNaN(t) ? true : t >= cutoffMs;
  });

  let symptomReports = 0;
  let hazardousWaste = 0;
  for (const session of recent) {
    symptomReports += session.symptoms.length;
    for (const item of session.waste) {
      if (item.type === 'dechet-sanitaire' || item.type === 'hydrocarbures') {
        hazardousWaste += item.count;
      }
    }
  }

  const notes: string[] = [];
  let delta = 0;

  if (symptomReports > 0) {
    delta += Math.min(0.3, symptomReports * 0.08);
    notes.push(`${symptomReports} symptôme(s) signalé(s) récemment`);
  } else {
    notes.push('Aucun symptôme récent signalé sur le spot');
  }

  if (hazardousWaste > 0) {
    delta += Math.min(0.15, hazardousWaste * 0.04);
    notes.push(`${hazardousWaste} déchet(s) sanitaire(s) ou hydrocarbure(s) observé(s)`);
  }

  return { delta, notes };
}

/**
 * Calcule P(risque sanitaire) à partir de la pluie 24 h, du score d'eau et des symptômes récents.
 */
export function computeHealthRiskOdds(
  conditions: Conditions | null,
  stats: SpotStats | null,
  recentSessions: readonly SurfSession[] = [],
  now = new Date(),
): OddsEstimate {
  const rain = scoreRain(conditions ? conditions.rainMm24h : null);
  const water = scoreWaterQuality(stats);
  const bio = scoreRecentSymptomsAndWaste(recentSessions, now);

  const prob = 0.06 + rain.delta + water.delta + bio.delta;
  const factors = [rain.note, water.note, ...bio.notes];

  return buildEstimate(prob, healthRatingLabel(clampProbability(prob)), factors);
}

function computeTableVerdict(goodWaves: OddsEstimate, healthRisk: OddsEstimate): string {
  if (healthRisk.probability >= 0.55) {
    return 'Prudence au tapis : risque sanitaire marqué';
  }
  if (goodWaves.probability >= 0.65 && healthRisk.probability <= 0.25) {
    return 'Tapis conseillé : belles cotes pour la session';
  }
  if (goodWaves.probability >= 0.45) {
    return 'Table jouable : examinez bien les cotes';
  }
  return 'Petite mise : vagues modestes aujourd’hui';
}

export function computeSpotOdds(
  spotId: string,
  conditions: Conditions | null,
  stats: SpotStats | null,
  recentSessions: readonly SurfSession[] = [],
  now = new Date(),
): SpotOddsResult {
  const goodWaves = computeWaveOdds(conditions, now);
  const healthRisk = computeHealthRiskOdds(conditions, stats, recentSessions, now);
  return {
    spotId,
    computedAt: now.toISOString(),
    goodWaves,
    healthRisk,
    tableVerdict: computeTableVerdict(goodWaves, healthRisk),
  };
}
