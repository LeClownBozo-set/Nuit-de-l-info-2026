import { formatFrenchHour } from './tide';
import type { HourlyForecastPoint } from './types';

export interface ChartPoint {
  at: string;
  hourLabel: string;
  waveHeightM: number;
  wavePeriodS: number;
  windKmh: number;
  windDirDeg: number;
  x: number;
  waveY: number;
  windY: number;
}

export interface ForecastChartGeometry {
  width: number;
  height: number;
  plotTop: number;
  plotBottom: number;
  maxWaveM: number;
  maxWindKmh: number;
  waveLinePath: string;
  waveAreaPath: string;
  windLinePath: string;
  points: ChartPoint[];
  peakWaveM: number;
  maxObservedWindKmh: number;
  bestHourLabel: string | null;
}

export const CHART_WIDTH = 640;
export const CHART_HEIGHT = 210;
const PAD_LEFT = 42;
const PAD_RIGHT = 42;
const PAD_TOP = 20;
const PAD_BOTTOM = 34;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function buildLinePath(coords: readonly { x: number; y: number }[]): string {
  return coords.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x},${pt.y}`).join(' ');
}

function selectBestHour(points: readonly HourlyForecastPoint[]): string | null {
  if (points.length === 0) return null;
  let best = points[0];
  let bestMetric = best.waveHeightM * 2 + best.wavePeriodS * 0.15 - best.windKmh * 0.06;

  for (let i = 1; i < points.length; i++) {
    const pt = points[i];
    const metric = pt.waveHeightM * 2 + pt.wavePeriodS * 0.15 - pt.windKmh * 0.06;
    if (metric > bestMetric) {
      bestMetric = metric;
      best = pt;
    }
  }
  return formatFrenchHour(best.at);
}

/**
 * Calcule la géométrie SVG pure du graphique houle + vent sur les prochaines heures.
 */
export function buildForecastChartGeometry(hourly: readonly HourlyForecastPoint[]): ForecastChartGeometry {
  const plotBottom = CHART_HEIGHT - PAD_BOTTOM;
  const plotHeight = plotBottom - PAD_TOP;
  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;

  if (hourly.length === 0) {
    return {
      width: CHART_WIDTH,
      height: CHART_HEIGHT,
      plotTop: PAD_TOP,
      plotBottom,
      maxWaveM: 2,
      maxWindKmh: 30,
      waveLinePath: '',
      waveAreaPath: '',
      windLinePath: '',
      points: [],
      peakWaveM: 0,
      maxObservedWindKmh: 0,
      bestHourLabel: null,
    };
  }

  const peakWaveM = Math.max(...hourly.map((p) => p.waveHeightM));
  const maxObservedWindKmh = Math.max(...hourly.map((p) => p.windKmh));
  const maxWaveM = Math.max(2, Math.ceil(peakWaveM * 2) / 2);
  const maxWindKmh = Math.max(30, Math.ceil(maxObservedWindKmh / 10) * 10);
  const stepX = hourly.length > 1 ? plotWidth / (hourly.length - 1) : 0;

  const points: ChartPoint[] = hourly.map((item, idx) => {
    const x = round1(PAD_LEFT + idx * stepX);
    const waveY = round1(plotBottom - (item.waveHeightM / maxWaveM) * plotHeight);
    const windY = round1(plotBottom - (item.windKmh / maxWindKmh) * plotHeight);
    return {
      at: item.at,
      hourLabel: formatFrenchHour(item.at),
      waveHeightM: item.waveHeightM,
      wavePeriodS: item.wavePeriodS,
      windKmh: item.windKmh,
      windDirDeg: item.windDirDeg,
      x,
      waveY,
      windY,
    };
  });

  const waveLinePath = buildLinePath(points.map((p) => ({ x: p.x, y: p.waveY })));
  const windLinePath = buildLinePath(points.map((p) => ({ x: p.x, y: p.windY })));
  const firstX = points[0].x;
  const lastX = points[points.length - 1].x;
  const waveAreaPath = `${waveLinePath} L${lastX},${plotBottom} L${firstX},${plotBottom} Z`;

  return {
    width: CHART_WIDTH,
    height: CHART_HEIGHT,
    plotTop: PAD_TOP,
    plotBottom,
    maxWaveM,
    maxWindKmh,
    waveLinePath,
    waveAreaPath,
    windLinePath,
    points,
    peakWaveM: round1(peakWaveM),
    maxObservedWindKmh: Math.round(maxObservedWindKmh),
    bestHourLabel: selectBestHour(hourly),
  };
}
