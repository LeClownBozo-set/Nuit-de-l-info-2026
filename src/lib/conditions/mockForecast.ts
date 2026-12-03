import { mockConditions } from '../mocks/conditions';
import type { Spot } from '../types';
import { normalizeDeg } from './scoring';
import type { HourlyForecastPoint, SpotForecast } from './types';

export const FORECAST_HOURS = 18;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Construit un jeu de prévisions horaires déterministe ancré sur `mockConditions`.
 * Utilisé comme repli hors ligne ou si Open-Meteo est indisponible.
 */
export function buildMockForecast(spot: Spot, now = new Date()): SpotForecast {
  const conditions = mockConditions(spot, now);
  const startMs = Date.parse(conditions.at);
  const baseMs = Number.isFinite(startMs) ? startMs : now.getTime();

  const hourly: HourlyForecastPoint[] = [];
  for (let h = 0; h < FORECAST_HOURS; h++) {
    const waveDelta = Math.sin((h / 6) * Math.PI) * 0.25;
    const windDelta = Math.cos((h / 5) * Math.PI) * 5;
    const waveHeightM = Math.max(0.2, round1(conditions.waveHeightM + waveDelta));
    const wavePeriodS = Math.max(5, Math.round(conditions.wavePeriodS + Math.sin(h / 4) * 1.5));
    const windKmh = Math.max(0, Math.round(conditions.windKmh + windDelta));

    hourly.push({
      at: new Date(baseMs + h * 3_600_000).toISOString(),
      waveHeightM,
      wavePeriodS,
      waveDirDeg: Math.round(normalizeDeg(conditions.waveDirDeg + Math.sin(h / 5) * 8)),
      windKmh,
      windDirDeg: Math.round(normalizeDeg(conditions.windDirDeg + Math.cos(h / 6) * 15)),
      seaTempC: conditions.seaTempC,
      seaLevelM: round1(Math.sin((2 * Math.PI * h) / 12.4) * 1.6),
      precipitationMm: h === 0 && (conditions.rainMm24h ?? 0) > 0 ? round1((conditions.rainMm24h ?? 0) / 6) : 0,
    });
  }

  return { conditions, hourly };
}
