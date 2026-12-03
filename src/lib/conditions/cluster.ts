import type { Spot } from '../types';
import type { SpotCluster } from './types';

const EARTH_RADIUS_KM = 6371;
const DEG_TO_RAD = Math.PI / 180;

/** Rayon par défaut (km) pour regrouper des spots proches sur la même maille météo. */
export const DEFAULT_CLUSTER_RADIUS_KM = 10;

/** Distance géodésique entre deux points GPS (formule de Haversine), en kilomètres. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const a = sinLat * sinLat + Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * sinLon * sinLon;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function roundCoord(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function coordinateKey(lat: number, lon: number): string {
  return `${roundCoord(lat, 2).toFixed(2)},${roundCoord(lon, 2).toFixed(2)}`;
}

/**
 * Regroupe les spots géographiquement proches (<= radiusKm) afin de réduire
 * le nombre de points interrogés auprès d'Open-Meteo (sobriété GreenSkill).
 */
export function clusterSpots(spots: readonly Spot[], radiusKm = DEFAULT_CLUSTER_RADIUS_KM): SpotCluster[] {
  const groups: { sumLat: number; sumLon: number; spots: Spot[] }[] = [];

  for (const spot of spots) {
    let target: (typeof groups)[number] | undefined;
    let bestDist = Infinity;

    for (const group of groups) {
      const centerLat = group.sumLat / group.spots.length;
      const centerLon = group.sumLon / group.spots.length;
      const dist = haversineKm(spot.lat, spot.lon, centerLat, centerLon);
      if (dist <= radiusKm && dist < bestDist) {
        bestDist = dist;
        target = group;
      }
    }

    if (target) {
      target.sumLat += spot.lat;
      target.sumLon += spot.lon;
      target.spots.push(spot);
    } else {
      groups.push({ sumLat: spot.lat, sumLon: spot.lon, spots: [spot] });
    }
  }

  return groups.map((group) => {
    const lat = roundCoord(group.sumLat / group.spots.length, 3);
    const lon = roundCoord(group.sumLon / group.spots.length, 3);
    return {
      key: coordinateKey(lat, lon),
      lat,
      lon,
      spots: group.spots,
    };
  });
}
