import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import { buildForecastChartGeometry, CHART_HEIGHT, CHART_WIDTH } from './chart';
import { buildMockForecast } from './mockForecast';

describe('chart — géométrie SVG du graphique houle et vent', () => {
  it('génère des courbes valides et repère le pic de houle et le meilleur créneau', () => {
    const forecast = buildMockForecast(MOCK_SPOTS[2], new Date('2026-12-03T10:00:00.000Z'));
    const geom = buildForecastChartGeometry(forecast.hourly);

    expect(geom.width).toBe(CHART_WIDTH);
    expect(geom.height).toBe(CHART_HEIGHT);
    expect(geom.points).toHaveLength(forecast.hourly.length);
    expect(geom.waveLinePath.startsWith('M')).toBe(true);
    expect(geom.waveAreaPath.endsWith('Z')).toBe(true);
    expect(geom.windLinePath.startsWith('M')).toBe(true);
    expect(geom.peakWaveM).toBeGreaterThan(0);
    expect(geom.maxWaveM).toBeGreaterThanOrEqual(geom.peakWaveM);
    expect(geom.bestHourLabel).toMatch(/^\d{2}h\d{2}$/);
  });

  it('gère proprement une série horaire vide', () => {
    const empty = buildForecastChartGeometry([]);
    expect(empty.points).toEqual([]);
    expect(empty.waveLinePath).toBe('');
    expect(empty.bestHourLabel).toBeNull();
  });
});
