import type { Spot } from '../types';

export interface ProjectedSpotPin {
  spotId: string;
  name: string;
  city: string;
  x: number;
  y: number;
  labelY: number;
}

export interface CoastMapGeometry {
  width: number;
  height: number;
  coastlinePath: string;
  landPath: string;
  pins: ProjectedSpotPin[];
}

export const MAP_WIDTH = 340;
export const MAP_HEIGHT = 420;

const MIN_LAT = 43.15;
const MAX_LAT = 48.35;
const MIN_LON = -5.1;
const MAX_LON = -0.3;
const PAD_LEFT = 36;
const PAD_RIGHT = 132;
const PAD_TOP = 26;
const PAD_BOTTOM = 26;

/** Contour simplifié de la côte atlantique française [lat, lon] du Finistère au Pays Basque. */
const ATLANTIC_COASTLINE: readonly [number, number][] = [
  [48.32, -4.77],
  [48.04, -4.73],
  [47.84, -4.35],
  [47.72, -3.96],
  [47.48, -3.12],
  [47.28, -2.51],
  [47.11, -2.16],
  [46.81, -2.06],
  [46.49, -1.78],
  [46.16, -1.16],
  [45.85, -1.21],
  [45.57, -1.07],
  [45.01, -1.2],
  [44.65, -1.25],
  [44.39, -1.25],
  [43.92, -1.36],
  [43.68, -1.44],
  [43.52, -1.53],
  [43.47, -1.57],
  [43.42, -1.62],
  [43.36, -1.78],
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Projette une coordonnée (lat, lon) dans le repère SVG de la côte atlantique. */
export function projectAtlanticCoord(lat: number, lon: number): { x: number; y: number } {
  const usableW = MAP_WIDTH - PAD_LEFT - PAD_RIGHT;
  const usableH = MAP_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const nx = (lon - MIN_LON) / (MAX_LON - MIN_LON);
  const ny = (MAX_LAT - lat) / (MAX_LAT - MIN_LAT);

  const clampedX = Math.max(0, Math.min(1, nx));
  const clampedY = Math.max(0, Math.min(1, ny));

  return {
    x: round1(PAD_LEFT + clampedX * usableW),
    y: round1(PAD_TOP + clampedY * usableH),
  };
}

/** Écarte verticalement les étiquettes des spots proches (Lacanau, Hossegor/Seignosse, Côte Basque). */
export function spreadLabelY(rawY: readonly number[], minGap = 20, minY = 20, maxY = MAP_HEIGHT - 16): number[] {
  const indexed = rawY.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  const placed = indexed.map((item) => Math.max(minY, Math.min(maxY, item.y)));

  for (let i = 1; i < placed.length; i++) {
    if (placed[i] - placed[i - 1] < minGap) {
      placed[i] = placed[i - 1] + minGap;
    }
  }

  for (let i = placed.length - 1; i >= 0; i--) {
    const limit = i === placed.length - 1 ? maxY : placed[i + 1] - minGap;
    if (placed[i] > limit) {
      placed[i] = Math.max(minY, limit);
    }
  }

  const out = new Array<number>(rawY.length);
  for (let i = 0; i < indexed.length; i++) {
    out[indexed[i].index] = round1(placed[i]);
  }
  return out;
}

/** Calcule les chemins SVG de la côte atlantique et les marqueurs des spots sans chevauchement. */
export function buildCoastMapGeometry(spots: readonly Spot[]): CoastMapGeometry {
  const coastPoints = ATLANTIC_COASTLINE.map(([lat, lon]) => projectAtlanticCoord(lat, lon));
  const coastSegments = coastPoints.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`);
  const coastlinePath = coastSegments.join(' ');
  const landPath = `${coastlinePath} L${MAP_WIDTH},${MAP_HEIGHT} L${MAP_WIDTH},0 Z`;

  const projected = spots.map((spot) => ({
    spot,
    ...projectAtlanticCoord(spot.lat, spot.lon),
  }));
  const labelYs = spreadLabelY(projected.map((p) => p.y));

  const pins: ProjectedSpotPin[] = projected.map((item, idx) => ({
    spotId: item.spot.id,
    name: item.spot.name,
    city: item.spot.city,
    x: item.x,
    y: item.y,
    labelY: labelYs[idx],
  }));

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    coastlinePath,
    landPath,
    pins,
  };
}
