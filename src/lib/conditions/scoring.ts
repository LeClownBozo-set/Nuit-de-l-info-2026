import type { Conditions } from '../types';
import type { SurfScore, WaterQualityBadge, WindOrientation } from './types';

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] as const;

const WIND_LABELS: Record<WindOrientation, string> = {
  glassy: 'Glassy',
  offshore: 'Offshore',
  cross: 'Side-shore',
  onshore: 'Onshore',
};

const SCORE_LABELS: Record<SurfScore['score'], string> = {
  0: 'Flat',
  1: 'Mou',
  2: 'Jouable',
  3: 'Ça rentre',
  4: 'Solide',
  5: 'Épique',
};

const SCORE_SUMMARIES: Record<SurfScore['score'], string> = {
  0: 'Trop petit pour sortir la planche.',
  1: 'Petites vagues ou plan d’eau agité, longboard conseillé.',
  2: 'De quoi se mettre à l’eau selon votre niveau.',
  3: 'Bonne houle et conditions propres, belle session en vue.',
  4: 'Houle solide et bien orientée, foncez au pic.',
  5: 'Conditions rares : houle longue et vent parfaitement calé.',
};

/** Normalise un angle en degrés dans [0, 360). */
export function normalizeDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return ((deg % 360) + 360) % 360;
}

/** Écart angulaire minimal entre deux directions, dans [0, 180]. */
export function angularDiffDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeDeg(a) - normalizeDeg(b));
  return diff > 180 ? 360 - diff : diff;
}

/** Convertit une direction en degrés en point cardinal français (N, NE, E, SE, S, SO, O, NO). */
export function degreesToCardinal(deg: number): (typeof CARDINALS)[number] {
  const index = Math.round(normalizeDeg(deg) / 45) % 8;
  return CARDINALS[index];
}

/**
 * Qualifie l'orientation du vent par rapport à la direction de la houle.
 * Sur la côte atlantique, un vent opposé à la houle (>= 120°) souffle de la terre (offshore).
 */
export function classifyWindOrientation(
  windKmh: number,
  windDirDeg: number,
  waveDirDeg: number,
): { orientation: WindOrientation; label: string } {
  if (windKmh <= 8) {
    return { orientation: 'glassy', label: WIND_LABELS.glassy };
  }
  const diff = angularDiffDeg(windDirDeg, waveDirDeg);
  if (diff >= 120) {
    return { orientation: 'offshore', label: WIND_LABELS.offshore };
  }
  if (diff <= 60) {
    return { orientation: 'onshore', label: WIND_LABELS.onshore };
  }
  return { orientation: 'cross', label: WIND_LABELS.cross };
}

/** Hauteur en mètres à la française : 1,6 et non 1.6. */
const metres = (value: number) => value.toFixed(1).replace('.', ',');

function scoreWaveHeight(heightM: number): { points: number; note: string } {
  if (heightM < 0.3) return { points: 0, note: `Houle quasi plate (${metres(heightM)} m)` };
  if (heightM < 0.6) return { points: 0.8, note: `Petite houle (${metres(heightM)} m)` };
  if (heightM < 1.0) return { points: 1.5, note: `Houle modérée (${metres(heightM)} m)` };
  if (heightM <= 2.2) return { points: 2.2, note: `Belle taille de houle (${metres(heightM)} m)` };
  if (heightM <= 3.0) return { points: 1.8, note: `Grosse houle (${metres(heightM)} m)` };
  return { points: 1.0, note: `Houle massive réservée aux experts (${metres(heightM)} m)` };
}

function scoreWavePeriod(periodS: number): { points: number; note: string } {
  if (periodS >= 12) return { points: 1.5, note: `Longue période (${periodS} s)` };
  if (periodS >= 9) return { points: 1.1, note: `Période correcte (${periodS} s)` };
  if (periodS >= 7) return { points: 0.7, note: `Période courte (${periodS} s)` };
  return { points: 0.2, note: `Clapot de vent (${periodS} s)` };
}

function scoreWind(windKmh: number, orientation: WindOrientation): { points: number; note: string } {
  if (orientation === 'glassy') {
    return { points: 1.3, note: `Plan d’eau glassy (${windKmh} km/h)` };
  }
  if (orientation === 'offshore') {
    const points = windKmh <= 25 ? 1.3 : 0.7;
    return { points, note: `Vent offshore (${windKmh} km/h)` };
  }
  if (orientation === 'cross') {
    const points = windKmh <= 18 ? 0.5 : 0;
    return { points, note: `Vent side-shore (${windKmh} km/h)` };
  }
  const points = windKmh <= 15 ? 0 : -0.5;
  return { points, note: `Vent onshore (${windKmh} km/h)` };
}

/** Arrondi à l'inférieur : 5/5 est réservé aux conditions qui cochent toutes les cases. */
function clampSurfScore(value: number): SurfScore['score'] {
  const rounded = Math.floor(value + 1e-9);
  if (rounded <= 0) return 0;
  if (rounded >= 5) return 5;
  return rounded as SurfScore['score'];
}

/**
 * Calcule le score « ça rentre ? » de 0 à 5 à partir de la houle, la période et le vent.
 */
export function computeSurfScore(conditions: Conditions): SurfScore {
  const windInfo = classifyWindOrientation(conditions.windKmh, conditions.windDirDeg, conditions.waveDirDeg);
  const height = scoreWaveHeight(conditions.waveHeightM);
  const period = scoreWavePeriod(conditions.wavePeriodS);
  const wind = scoreWind(conditions.windKmh, windInfo.orientation);

  const raw = conditions.waveHeightM < 0.3 ? 0 : height.points + period.points + wind.points;
  const score = clampSurfScore(raw);

  return {
    score,
    label: SCORE_LABELS[score],
    summary: SCORE_SUMMARIES[score],
    windOrientation: windInfo.orientation,
    windOrientationLabel: windInfo.label,
    factors: [height.note, period.note, wind.note],
  };
}

/** Classe le score de qualité d'eau Surfrider (0-100 ou null) en badge lisible. */
export function classifyWaterQuality(score: number | null): WaterQualityBadge {
  if (score === null) {
    return { label: 'Données insuffisantes', shortLabel: 'À documenter', tone: 'neutral' };
  }
  if (score >= 75) {
    return { label: 'Bonne qualité', shortLabel: 'Bonne', tone: 'ok' };
  }
  if (score >= 50) {
    return { label: 'Qualité moyenne · vigilance', shortLabel: 'Vigilance', tone: 'warn' };
  }
  return { label: 'Qualité dégradée · prudence', shortLabel: 'Dégradée', tone: 'danger' };
}
