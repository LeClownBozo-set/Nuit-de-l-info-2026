import type { Conditions, Spot } from '../types';

export interface HourlyForecastPoint {
  /** ISO 8601 (UTC) */
  at: string;
  waveHeightM: number;
  wavePeriodS: number;
  waveDirDeg: number;
  windKmh: number;
  windDirDeg: number;
  seaTempC?: number;
  seaLevelM?: number;
  precipitationMm?: number;
}

export interface SpotForecast {
  conditions: Conditions;
  /** Prévisions horaires à partir de l'heure courante (jusqu'à 18 h). */
  hourly: HourlyForecastPoint[];
}

export type WindOrientation = 'glassy' | 'offshore' | 'cross' | 'onshore';

export interface SurfScore {
  /** Score « ça rentre ? » de 0 (flat) à 5 (épique). */
  score: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
  summary: string;
  windOrientation: WindOrientation;
  windOrientationLabel: string;
  factors: string[];
}

export type TideTrend = 'rising' | 'falling' | 'unknown';

export interface TideStatus {
  trend: TideTrend;
  label: string;
  nextEventLabel: string | null;
  nextEventAt: string | null;
}

export type WaterQualityTone = 'ok' | 'warn' | 'danger' | 'neutral';

export interface WaterQualityBadge {
  label: string;
  shortLabel: string;
  tone: WaterQualityTone;
}

export interface SpotCluster {
  key: string;
  lat: number;
  lon: number;
  spots: Spot[];
}
