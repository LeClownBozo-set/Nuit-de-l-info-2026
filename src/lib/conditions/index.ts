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
export { surfScoreLevel, waterTone, waveHeightLevel, wavePeriodLevel, windTone } from './board';
export type { CellLevel, CellTone } from './board';
export { buildForecastChartGeometry, CHART_HEIGHT, CHART_WIDTH } from './chart';
export type { ChartPoint, ForecastChartGeometry } from './chart';
export { clusterSpots, coordinateKey, DEFAULT_CLUSTER_RADIUS_KM, haversineKm } from './cluster';
export { buildSpotsOverview, filterAndSortSpots, pickFeaturedSpot } from './homeView';
export type { SpotOverview, SpotSortKey } from './homeView';
export { buildCoastMapGeometry, MAP_HEIGHT, MAP_WIDTH, projectAtlanticCoord, spreadLabelY } from './map';
export type { CoastMapGeometry, ProjectedSpotPin } from './map';
export { buildMockForecast, FORECAST_HOURS } from './mockForecast';
export { formatFrenchDate, RECENT_ALERT_DAYS, summarizeSpotReports } from './reports';
export type { RecentReportItem, SpotAlertSummary } from './reports';
export {
  angularDiffDeg,
  classifyWaterQuality,
  classifyWindOrientation,
  computeSurfScore,
  degreesToCardinal,
  normalizeDeg,
} from './scoring';
export { computeNextTide, formatFrenchHour, getTideStatus, parseOpenMeteoTime } from './tide';
export { getSpotWebcam, isSafeHttpUrl } from './webcams';
export type { SpotWebcam } from './webcams';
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
