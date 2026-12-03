import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import { fetchConditions } from './index';
import {
  buildForecastUrl,
  buildMarineUrl,
  clearConditionsCache,
  fetchConditionsForSpots,
  fetchSpotForecast,
  normalizeBatchPayload,
  OPEN_METEO_REVALIDATE_S,
  parseOpenMeteoForecast,
  sumRainLast24h,
  type OpenMeteoForecastResponse,
  type OpenMeteoMarineResponse,
} from './openMeteo';
import { clusterSpots } from './cluster';

const NOW = new Date('2026-12-03T12:15:00.000Z');

function makeHourlyTimes(startIso: string, count: number): string[] {
  const start = Date.parse(startIso);
  return Array.from({ length: count }, (_, h) => new Date(start + h * 3_600_000).toISOString().slice(0, 16));
}

function makeMarineFixture(waveHeight = 1.6, period = 13): OpenMeteoMarineResponse {
  const times = makeHourlyTimes('2026-12-03T00:00:00.000Z', 48);
  return {
    latitude: 43.68,
    longitude: -1.44,
    hourly: {
      time: times,
      wave_height: times.map((_, h) => Number((waveHeight + Math.sin(h / 4) * 0.2).toFixed(2))),
      wave_period: times.map(() => period),
      wave_direction: times.map(() => 290),
      sea_surface_temperature: times.map(() => 14.3),
      sea_level_height_msl: times.map((_, h) => Number(Math.sin((2 * Math.PI * h) / 12.4).toFixed(3))),
    },
  };
}

function makeForecastFixture(windKmh = 11, rainPerHour = 0.5): OpenMeteoForecastResponse {
  // 24h passées + 48h futures
  const times = makeHourlyTimes('2026-12-02T00:00:00.000Z', 72);
  return {
    latitude: 43.68,
    longitude: -1.44,
    hourly: {
      time: times,
      wind_speed_10m: times.map(() => windKmh),
      wind_direction_10m: times.map(() => 105),
      precipitation: times.map((_, i) => (i >= 13 && i <= 36 ? rainPerHour : 0)),
    },
  };
}

function mockOpenMeteoFetch(marineBody: unknown, forecastBody: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    const body = url.includes('marine-api.open-meteo.com') ? marineBody : forecastBody;
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  });
}

describe('openMeteo — parsing, cache 30 min, regroupement et repli', () => {
  beforeEach(() => {
    clearConditionsCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('construit des URLs Open-Meteo groupées avec tous les paramètres attendus', () => {
    const clusters = clusterSpots(MOCK_SPOTS);
    const marineUrl = buildMarineUrl(clusters);
    const forecastUrl = buildForecastUrl(clusters);

    expect(marineUrl).toContain('marine-api.open-meteo.com/v1/marine');
    expect(marineUrl).toContain('sea_level_height_msl');
    expect(marineUrl).toContain('sea_surface_temperature');
    expect(marineUrl).toContain('forecast_days=2');

    expect(forecastUrl).toContain('api.open-meteo.com/v1/forecast');
    expect(forecastUrl).toContain('wind_speed_10m');
    expect(forecastUrl).toContain('precipitation');
    expect(forecastUrl).toContain('past_days=1');
  });

  it('normalise une réponse unitaire ou un tableau de lot Open-Meteo', () => {
    const single = makeMarineFixture();
    expect(normalizeBatchPayload<OpenMeteoMarineResponse>(single, 1)).toHaveLength(1);
    expect(normalizeBatchPayload<OpenMeteoMarineResponse>([single, single], 2)).toHaveLength(2);
    expect(normalizeBatchPayload<OpenMeteoMarineResponse>(single, 2)).toEqual([]);
    expect(normalizeBatchPayload<OpenMeteoMarineResponse>(null, 1)).toEqual([]);
  });

  it('somme les précipitations des dernières 24 h ou renvoie null si absentes', () => {
    const forecast = makeForecastFixture(12, 0.5);
    const rain = sumRainLast24h(forecast.hourly?.time, forecast.hourly?.precipitation, NOW.getTime());
    expect(rain).toBe(12);
    expect(sumRainLast24h(undefined, undefined, NOW.getTime())).toBeNull();
  });

  it('parse Marine + Forecast en Conditions live avec marée et prévisions horaires', () => {
    const parsed = parseOpenMeteoForecast('hossegor-la-graviere', makeMarineFixture(), makeForecastFixture(), NOW);
    expect(parsed).not.toBeNull();
    expect(parsed!.conditions.spotId).toBe('hossegor-la-graviere');
    expect(parsed!.conditions.origin).toBe('live');
    expect(parsed!.conditions.waveHeightM).toBeGreaterThan(1);
    expect(parsed!.conditions.wavePeriodS).toBe(13);
    expect(parsed!.conditions.windKmh).toBe(11);
    expect(parsed!.conditions.seaTempC).toBe(14.3);
    expect(parsed!.conditions.rainMm24h).toBe(12);
    expect(parsed!.conditions.tide?.nextHigh).toBeDefined();
    expect(parsed!.conditions.tide?.nextLow).toBeDefined();
    expect(parsed!.hourly).toHaveLength(18);
  });

  it('renvoie null quand la houle est absente des données Marine', () => {
    const empty: OpenMeteoMarineResponse = { hourly: { time: ['2026-12-03T12:00'], wave_height: [null] } };
    expect(parseOpenMeteoForecast('x', empty, makeForecastFixture(), NOW)).toBeNull();
  });

  it('charge les 8 spots en 2 requêtes groupées (4 clusters) et met en cache 30 min', async () => {
    const marineBatch = Array.from({ length: 4 }, (_, i) => makeMarineFixture(1.2 + i * 0.3, 12));
    const forecastBatch = Array.from({ length: 4 }, () => makeForecastFixture(10, 0));
    const fetchSpy = mockOpenMeteoFetch(marineBatch, forecastBatch);

    const first = await fetchConditionsForSpots(MOCK_SPOTS, NOW);
    expect(first.size).toBe(8);
    expect(first.get('hossegor-la-graviere')?.origin).toBe('live');
    // 1 appel Marine + 1 appel Forecast pour les 8 spots réunis !
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Vérifie que revalidate: 1800 est bien passé à fetch (GreenSkill)
    const firstCallOptions = fetchSpy.mock.calls[0][1] as { next?: { revalidate?: number } } | undefined;
    expect(firstCallOptions?.next?.revalidate).toBe(OPEN_METEO_REVALIDATE_S);

    // Un 2e chargement 10 min plus tard ne fait AUCUN appel réseau
    const tenMinLater = new Date(NOW.getTime() + 10 * 60_000);
    const second = await fetchConditionsForSpots(MOCK_SPOTS, tenMinLater);
    expect(second.size).toBe(8);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Un accès unitaire via fetchConditions utilise aussi le cache sans nouvel appel
    const single = await fetchConditions(MOCK_SPOTS[2], tenMinLater);
    expect(single.spotId).toBe(MOCK_SPOTS[2].id);
    expect(single.origin).toBe('live');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('réutilise le cache d’un spot voisin (Hossegor -> Seignosse à 2,2 km)', async () => {
    const fetchSpy = mockOpenMeteoFetch(makeMarineFixture(1.8, 14), makeForecastFixture(8, 0));
    const hossegor = MOCK_SPOTS.find((s) => s.id === 'hossegor-la-graviere')!;
    const seignosse = MOCK_SPOTS.find((s) => s.id === 'seignosse-les-estagnots')!;

    const a = await fetchSpotForecast(hossegor, NOW);
    const b = await fetchSpotForecast(seignosse, NOW);

    expect(a.conditions.spotId).toBe(hossegor.id);
    expect(b.conditions.spotId).toBe(seignosse.id);
    expect(b.conditions.waveHeightM).toBe(a.conditions.waveHeightM);
    // Un seul duo d'appels pour les deux spots voisins
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('déduplique les appels concurrents sur le même spot', async () => {
    const fetchSpy = mockOpenMeteoFetch(makeMarineFixture(1.5, 11), makeForecastFixture(14, 2));
    const spot = MOCK_SPOTS[0];

    const [c1, c2, f3] = await Promise.all([
      fetchConditions(spot, NOW),
      fetchConditions(spot, NOW),
      fetchSpotForecast(spot, NOW),
    ]);

    expect(c1.waveHeightM).toBe(c2.waveHeightM);
    expect(f3.conditions.waveHeightM).toBe(c1.waveHeightM);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('bascule proprement sur les conditions de démo si Open-Meteo échoue', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('réseau indisponible'));
    const spot = MOCK_SPOTS[0];

    const forecast = await fetchSpotForecast(spot, NOW);
    expect(forecast.conditions.spotId).toBe(spot.id);
    expect(forecast.conditions.origin).toBe('mock');
    expect(forecast.conditions.waveHeightM).toBeGreaterThan(0);
    expect(forecast.hourly).toHaveLength(18);
  });

  it('bascule sur les conditions de démo en cas de réponse HTTP 500', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('erreur', { status: 500 }));
    const c = await fetchConditions(MOCK_SPOTS[1], NOW);
    expect(c.origin).toBe('mock');
    expect(c.spotId).toBe(MOCK_SPOTS[1].id);
  });
});
