import type { Conditions, Spot } from '../types';
import { fetchConditionsForSpots, fetchForecastsForSpots, fetchSpotForecast, clearConditionsCache } from './openMeteo';

/**
 * Fournisseur de conditions (périmètre personne 2).
 * Interroge Open-Meteo Marine + Forecast avec cache 30 min, regroupement des spots proches
 * et repli déterministe sur les données de démo si l'API est indisponible.
 * Signature conservée pour src/lib/data.
 */
export async function fetchConditions(spot: Spot, now = new Date()): Promise<Conditions> {
  const forecast = await fetchSpotForecast(spot, now);
  return forecast.conditions;
}

export { clearConditionsCache, fetchConditionsForSpots, fetchForecastsForSpots, fetchSpotForecast };
export { clusterSpots, coordinateKey, DEFAULT_CLUSTER_RADIUS_KM, haversineKm } from './cluster';
export { buildMockForecast, FORECAST_HOURS } from './mockForecast';
export {
  angularDiffDeg,
  classifyWaterQuality,
  classifyWindOrientation,
  computeSurfScore,
  degreesToCardinal,
  normalizeDeg,
} from './scoring';
export { computeNextTide, formatFrenchHour, getTideStatus, parseOpenMeteoTime } from './tide';
export type {
  HourlyForecastPoint,
  SpotCluster,
  SpotForecast,
  SurfScore,
  TideStatus,
  TideTrend,
  WaterQualityBadge,
  WaterQualityTone,
  WindOrientation,
} from './types';
