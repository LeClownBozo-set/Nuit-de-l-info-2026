import type { WindOrientation } from './types';

/** Niveau d'une case du bulletin, de 1 (faible) à 5 (fort), comme les cases colorées d'un tableau de prévisions. */
export type CellLevel = 1 | 2 | 3 | 4 | 5;

/** Ton d'une case qualitative : favorable, à surveiller, défavorable, ou sans donnée. */
export type CellTone = 'good' | 'warn' | 'bad' | 'none';

function levelFromThresholds(value: number, thresholds: readonly [number, number, number, number]): CellLevel {
  const index = thresholds.findIndex((limit) => value < limit);
  return (index === -1 ? 5 : index + 1) as CellLevel;
}

/** Hauteur de houle (m) : sous 0,5 m presque plat, à partir de 2,2 m grosse houle. */
export function waveHeightLevel(heightM: number): CellLevel {
  return levelFromThresholds(heightM, [0.5, 1, 1.5, 2.2]);
}

/** Période (s) : sous 7 s clapot de vent, à partir de 13 s houle longue et puissante. */
export function wavePeriodLevel(periodS: number): CellLevel {
  return levelFromThresholds(periodS, [7, 9, 11, 13]);
}

/** Score surf 0 à 5 ramené sur l'échelle des cases (0 et 1 partagent la plus pâle). */
export function surfScoreLevel(score: number): CellLevel {
  return Math.min(5, Math.max(1, Math.round(score))) as CellLevel;
}

/** Vent : de terre ou absent, c'est favorable ; de mer, défavorable ; de travers, neutre. */
export function windTone(orientation: WindOrientation): CellTone {
  if (orientation === 'glassy' || orientation === 'offshore') return 'good';
  if (orientation === 'onshore') return 'bad';
  return 'warn';
}

/** Qualité d'eau sur 100, mêmes seuils que le badge : bonne dès 75, vigilance dès 50. */
export function waterTone(score: number | null): CellTone {
  if (score === null) return 'none';
  if (score >= 75) return 'good';
  if (score >= 50) return 'warn';
  return 'bad';
}
