import type { Conditions, Spot } from '../types';
import { clusterSpots, DEFAULT_CLUSTER_RADIUS_KM, haversineKm } from './cluster';
import { buildMockForecast, FORECAST_HOURS } from './mockForecast';
import { normalizeDeg } from './scoring';
import { computeNextTide, parseOpenMeteoTime } from './tide';
import type { HourlyForecastPoint, SpotCluster, SpotForecast } from './types';

export const MARINE_API_URL = 'https://marine-api.open-meteo.com/v1/marine';
export const FORECAST_API_URL = 'https://api.open-meteo.com/v1/forecast';
/** Durée de cache imposée (30 min, sobriété GreenSkill). */
export const OPEN_METEO_REVALIDATE_S = 1800;

const CACHE_TTL_MS = OPEN_METEO_REVALIDATE_S * 1000;
const FALLBACK_TTL_MS = 60_000;
const FETCH_TIMEOUT_MS = 5000;
const HOURS_24_MS = 24 * 3_600_000;

export interface OpenMeteoMarineHourly {
  time?: string[];
  wave_height?: (number | null)[];
  wave_period?: (number | null)[];
  wave_direction?: (number | null)[];
  sea_surface_temperature?: (number | null)[];
  sea_level_height_msl?: (number | null)[];
}

export interface OpenMeteoMarineResponse {
  latitude?: number;
  longitude?: number;
  hourly?: OpenMeteoMarineHourly;
}

export interface OpenMeteoForecastHourly {
  time?: string[];
  wind_speed_10m?: (number | null)[];
  wind_direction_10m?: (number | null)[];
  precipitation?: (number | null)[];
}

export interface OpenMeteoForecastResponse {
  latitude?: number;
  longitude?: number;
  hourly?: OpenMeteoForecastHourly;
}

interface ForecastSample {
  windKmh?: number;
  windDirDeg?: number;
  precipitationMm?: number;
}

interface CachedEntry {
  lat: number;
  lon: number;
  forecast: SpotForecast;
  expiresAt: number;
}

const clusterCache = new Map<string, CachedEntry>();
const spotCache = new Map<string, CachedEntry>();
const inFlightClusters = new Map<string, Promise<SpotForecast | null>>();

/** Réinitialise le cache mémoire (réservé aux tests). */
export function clearConditionsCache(): void {
  clusterCache.clear();
  spotCache.clear();
  inFlightClusters.clear();
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function buildMarineUrl(clusters: readonly SpotCluster[]): string {
  const params = new URLSearchParams({
    latitude: clusters.map((c) => c.lat.toFixed(4)).join(','),
    longitude: clusters.map((c) => c.lon.toFixed(4)).join(','),
    hourly: 'wave_height,wave_period,wave_direction,sea_surface_temperature,sea_level_height_msl',
    forecast_days: '2',
    timezone: 'GMT',
  });
  return `${MARINE_API_URL}?${params.toString()}`;
}

export function buildForecastUrl(clusters: readonly SpotCluster[]): string {
  const params = new URLSearchParams({
    latitude: clusters.map((c) => c.lat.toFixed(4)).join(','),
    longitude: clusters.map((c) => c.lon.toFixed(4)).join(','),
    hourly: 'wind_speed_10m,wind_direction_10m,precipitation',
    past_days: '1',
    forecast_days: '2',
    wind_speed_unit: 'kmh',
    timezone: 'GMT',
  });
  return `${FORECAST_API_URL}?${params.toString()}`;
}

/** Open-Meteo renvoie un objet pour 1 point et un tableau pour N >= 2 points. */
export function normalizeBatchPayload<T>(payload: unknown, expectedCount: number): T[] {
  if (expectedCount <= 0) return [];
  if (Array.isArray(payload)) {
    return payload.length >= expectedCount ? (payload.slice(0, expectedCount) as T[]) : [];
  }
  if (expectedCount === 1 && payload !== null && typeof payload === 'object') {
    return [payload as T];
  }
  return [];
}

function findClosestHourIndex(times: readonly string[], nowMs: number): number {
  let chosen = -1;
  for (let i = 0; i < times.length; i++) {
    const ms = parseOpenMeteoTime(times[i]);
    if (ms === null) continue;
    if (ms <= nowMs) {
      chosen = i;
    } else if (chosen === -1) {
      return i;
    } else {
      break;
    }
  }
  return chosen;
}

function toFinite(value: number | null | undefined): number | undefined {
  return value !== null && value !== undefined && Number.isFinite(value) ? value : undefined;
}

function pickFinite(values: readonly (number | null)[] | undefined, index: number, radius = 2): number | null {
  if (!values || index < 0 || index >= values.length) return null;
  const direct = toFinite(values[index]);
  if (direct !== undefined) return direct;
  for (let delta = 1; delta <= radius; delta++) {
    const neighbor = toFinite(values[index - delta]) ?? toFinite(values[index + delta]);
    if (neighbor !== undefined) return neighbor;
  }
  return null;
}

function indexForecastSamples(forecast: OpenMeteoForecastResponse): Map<number, ForecastSample> {
  const hourly = forecast.hourly;
  const map = new Map<number, ForecastSample>();
  if (!hourly?.time) return map;

  for (let i = 0; i < hourly.time.length; i++) {
    const ms = parseOpenMeteoTime(hourly.time[i]);
    if (ms === null) continue;
    map.set(ms, {
      windKmh: toFinite(hourly.wind_speed_10m?.[i]),
      windDirDeg: toFinite(hourly.wind_direction_10m?.[i]),
      precipitationMm: toFinite(hourly.precipitation?.[i]),
    });
  }
  return map;
}

export function sumRainLast24h(
  times: readonly string[] | undefined,
  precipitation: readonly (number | null)[] | undefined,
  nowMs: number,
): number | null {
  if (!times || !precipitation) return null;
  const windowStart = nowMs - HOURS_24_MS;
  let total = 0;
  let count = 0;

  const len = Math.min(times.length, precipitation.length);
  for (let i = 0; i < len; i++) {
    const ms = parseOpenMeteoTime(times[i]);
    const mm = precipitation[i];
    if (ms === null || mm === null || !Number.isFinite(mm)) continue;
    if (ms > windowStart && ms <= nowMs) {
      total += Math.max(0, mm);
      count++;
    }
  }
  return count > 0 ? round1(total) : null;
}

function buildHourlyPoint(
  hourly: OpenMeteoMarineHourly,
  index: number,
  ms: number,
  sample: ForecastSample | undefined,
  fallbackWaveH: number,
  fallbackPeriod: number,
): HourlyForecastPoint {
  const waveH = pickFinite(hourly.wave_height, index, 1) ?? fallbackWaveH;
  const waveP = pickFinite(hourly.wave_period, index, 1) ?? fallbackPeriod;
  const waveD = pickFinite(hourly.wave_direction, index, 1) ?? 270;
  const seaTemp = pickFinite(hourly.sea_surface_temperature, index, 0);
  const seaLevel = pickFinite(hourly.sea_level_height_msl, index, 0);

  return {
    at: new Date(ms).toISOString(),
    waveHeightM: round1(Math.max(0, waveH)),
    wavePeriodS: Math.max(1, Math.round(waveP)),
    waveDirDeg: Math.round(normalizeDeg(waveD)),
    windKmh: Math.max(0, Math.round(sample?.windKmh ?? 0)),
    windDirDeg: Math.round(normalizeDeg(sample?.windDirDeg ?? 0)),
    seaTempC: seaTemp === null ? undefined : round1(seaTemp),
    seaLevelM: seaLevel === null ? undefined : round1(seaLevel),
    precipitationMm: sample?.precipitationMm === undefined ? undefined : round1(Math.max(0, sample.precipitationMm)),
  };
}

function buildHourlySeries(
  hourly: OpenMeteoMarineHourly,
  times: readonly string[],
  startIndex: number,
  forecastMap: Map<number, ForecastSample>,
  fallbackWaveH: number,
  fallbackPeriod: number,
): HourlyForecastPoint[] {
  const result: HourlyForecastPoint[] = [];
  const end = Math.min(times.length, startIndex + FORECAST_HOURS);
  for (let i = startIndex; i < end; i++) {
    const ms = parseOpenMeteoTime(times[i]);
    if (ms === null) continue;
    result.push(buildHourlyPoint(hourly, i, ms, forecastMap.get(ms), fallbackWaveH, fallbackPeriod));
  }
  return result;
}

function buildCurrentConditions(
  spotId: string,
  marineHourly: OpenMeteoMarineHourly,
  times: readonly string[],
  currentIdx: number,
  waveHeightM: number,
  wavePeriodS: number,
  forecast: OpenMeteoForecastResponse,
  forecastMap: Map<number, ForecastSample>,
  now: Date,
): Conditions {
  const currentMs = parseOpenMeteoTime(times[currentIdx]) ?? now.getTime();
  const waveDirDeg = pickFinite(marineHourly.wave_direction, currentIdx) ?? 270;
  const seaTempC = pickFinite(marineHourly.sea_surface_temperature, currentIdx);
  const currentWind = forecastMap.get(currentMs);

  return {
    spotId,
    at: new Date(currentMs).toISOString(),
    waveHeightM: round1(Math.max(0, waveHeightM)),
    wavePeriodS: Math.max(1, Math.round(wavePeriodS)),
    waveDirDeg: Math.round(normalizeDeg(waveDirDeg)),
    windKmh: Math.max(0, Math.round(currentWind?.windKmh ?? 0)),
    windDirDeg: Math.round(normalizeDeg(currentWind?.windDirDeg ?? 0)),
    seaTempC: seaTempC === null ? undefined : round1(seaTempC),
    tide: computeNextTide(times, marineHourly.sea_level_height_msl, now),
    rainMm24h: sumRainLast24h(forecast.hourly?.time, forecast.hourly?.precipitation, now.getTime()),
    origin: 'live',
  };
}

/**
 * Parse une paire de réponses Open-Meteo (Marine + Forecast) en `Conditions` et prévisions horaires.
 * Renvoie `null` si les données de houle essentielles manquent.
 */
export function parseOpenMeteoForecast(
  spotId: string,
  marine: OpenMeteoMarineResponse,
  forecast: OpenMeteoForecastResponse,
  now = new Date(),
): SpotForecast | null {
  const marineHourly = marine.hourly;
  const times = marineHourly?.time;
  if (!marineHourly || !times || times.length === 0) return null;

  const currentIdx = findClosestHourIndex(times, now.getTime());
  if (currentIdx === -1) return null;

  const waveHeightM = pickFinite(marineHourly.wave_height, currentIdx);
  if (waveHeightM === null) return null;

  const wavePeriodS = pickFinite(marineHourly.wave_period, currentIdx) ?? 8;
  const forecastMap = indexForecastSamples(forecast);
  const conditions = buildCurrentConditions(
    spotId,
    marineHourly,
    times,
    currentIdx,
    waveHeightM,
    wavePeriodS,
    forecast,
    forecastMap,
    now,
  );
  const hourly = buildHourlySeries(marineHourly, times, currentIdx, forecastMap, waveHeightM, wavePeriodS);
  return { conditions, hourly };
}

function adaptForecastToSpot(forecast: SpotForecast, spotId: string): SpotForecast {
  return {
    conditions: { ...forecast.conditions, spotId },
    hourly: forecast.hourly,
  };
}

function findCachedEntry(spot: Spot, nowMs: number): CachedEntry | undefined {
  const direct = spotCache.get(spot.id);
  if (direct && direct.expiresAt > nowMs) return direct;

  for (const entry of clusterCache.values()) {
    if (entry.expiresAt <= nowMs) continue;
    if (haversineKm(spot.lat, spot.lon, entry.lat, entry.lon) <= DEFAULT_CLUSTER_RADIUS_KM) {
      spotCache.set(spot.id, entry);
      return entry;
    }
  }
  return undefined;
}

function storeClusterEntry(cluster: SpotCluster, forecast: SpotForecast, expiresAt: number): void {
  const entry: CachedEntry = { lat: cluster.lat, lon: cluster.lon, forecast, expiresAt };
  clusterCache.set(cluster.key, entry);
  for (const spot of cluster.spots) {
    spotCache.set(spot.id, entry);
  }
}

async function fetchOpenMeteoJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    next: { revalidate: OPEN_METEO_REVALIDATE_S },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }
  return res.json();
}

function isUnmockedVitest(): boolean {
  return Boolean(process.env.VITEST) && !('mock' in globalThis.fetch);
}

async function fetchClustersBatch(
  clusters: readonly SpotCluster[],
  now: Date,
): Promise<Map<string, SpotForecast | null>> {
  const results = new Map<string, SpotForecast | null>();
  if (clusters.length === 0 || isUnmockedVitest()) return results;

  try {
    const [marineRaw, forecastRaw] = await Promise.all([
      fetchOpenMeteoJson(buildMarineUrl(clusters)),
      fetchOpenMeteoJson(buildForecastUrl(clusters)),
    ]);

    const marines = normalizeBatchPayload<OpenMeteoMarineResponse>(marineRaw, clusters.length);
    const forecasts = normalizeBatchPayload<OpenMeteoForecastResponse>(forecastRaw, clusters.length);
    const nowMs = now.getTime();

    for (let i = 0; i < clusters.length; i++) {
      const cluster = clusters[i];
      const marine = marines[i];
      const forecast = forecasts[i];
      const parsed =
        marine && forecast ? parseOpenMeteoForecast(cluster.spots[0].id, marine, forecast, now) : null;
      if (parsed) {
        storeClusterEntry(cluster, parsed, nowMs + CACHE_TTL_MS);
      }
      results.set(cluster.key, parsed);
    }
  } catch {
    // Repli géré proprement par l'appelant (données de démo).
  }

  return results;
}

function resolveWithFallback(spot: Spot, parsed: SpotForecast | null, now: Date): SpotForecast {
  if (parsed) return adaptForecastToSpot(parsed, spot.id);
  const fallback = buildMockForecast(spot, now);
  spotCache.set(spot.id, {
    lat: spot.lat,
    lon: spot.lon,
    forecast: fallback,
    expiresAt: now.getTime() + FALLBACK_TTL_MS,
  });
  return fallback;
}

/**
 * Charge les prévisions (conditions actuelles + série horaire) pour un ensemble de spots :
 * - Réutilise le cache mémoire 30 min et le voisinage géographique (<= 10 km)
 * - Regroupe les spots manquants en clusters et émet 1 appel Marine + 1 appel Forecast groupés
 * - Déduplique les appels concurrents en cours et bascule sur un repli déterministe en cas d'erreur.
 */
export async function fetchForecastsForSpots(
  spots: readonly Spot[],
  now = new Date(),
): Promise<Map<string, SpotForecast>> {
  const nowMs = now.getTime();
  const resolved = new Map<string, SpotForecast>();
  const missing: Spot[] = [];

  for (const spot of spots) {
    const cached = findCachedEntry(spot, nowMs);
    if (cached) {
      resolved.set(spot.id, adaptForecastToSpot(cached.forecast, spot.id));
    } else {
      missing.push(spot);
    }
  }

  if (missing.length === 0) return resolved;

  const clusters = clusterSpots(missing, DEFAULT_CLUSTER_RADIUS_KM);
  const toFetch = clusters.filter((c) => !inFlightClusters.has(c.key));

  if (toFetch.length > 0) {
    const batchPromise = fetchClustersBatch(toFetch, now);
    for (const cluster of toFetch) {
      const clusterPromise = batchPromise
        .then((map) => map.get(cluster.key) ?? null)
        .finally(() => {
          inFlightClusters.delete(cluster.key);
        });
      inFlightClusters.set(cluster.key, clusterPromise);
    }
  }

  const settled = await Promise.all(
    clusters.map(async (cluster) => ({
      cluster,
      forecast: (await inFlightClusters.get(cluster.key)) ?? null,
    })),
  );

  for (const { cluster, forecast } of settled) {
    for (const spot of cluster.spots) {
      resolved.set(spot.id, resolveWithFallback(spot, forecast, now));
    }
  }

  return resolved;
}

/** Prévisions complètes (conditions actuelles + prochaines heures) pour un spot. */
export async function fetchSpotForecast(spot: Spot, now = new Date()): Promise<SpotForecast> {
  const map = await fetchForecastsForSpots([spot], now);
  return map.get(spot.id) ?? buildMockForecast(spot, now);
}

/** Conditions actuelles pour une liste de spots en une passe groupée et mise en cache. */
export async function fetchConditionsForSpots(
  spots: readonly Spot[],
  now = new Date(),
): Promise<Map<string, Conditions>> {
  const forecasts = await fetchForecastsForSpots(spots, now);
  const map = new Map<string, Conditions>();
  for (const [spotId, forecast] of forecasts) {
    map.set(spotId, forecast.conditions);
  }
  return map;
}
