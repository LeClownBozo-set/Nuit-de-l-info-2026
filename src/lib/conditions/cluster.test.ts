import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import { clusterSpots, coordinateKey, haversineKm } from './cluster';

describe('cluster — regroupement des spots proches (GreenSkill)', () => {
  it('calcule une distance Haversine cohérente entre spots atlantiques', () => {
    const hossegor = MOCK_SPOTS.find((s) => s.id === 'hossegor-la-graviere')!;
    const seignosse = MOCK_SPOTS.find((s) => s.id === 'seignosse-les-estagnots')!;
    const laTorche = MOCK_SPOTS.find((s) => s.id === 'plomeur-la-torche')!;

    const nearKm = haversineKm(hossegor.lat, hossegor.lon, seignosse.lat, seignosse.lon);
    expect(nearKm).toBeGreaterThan(1.5);
    expect(nearKm).toBeLessThan(3.5);

    const farKm = haversineKm(hossegor.lat, hossegor.lon, laTorche.lat, laTorche.lon);
    expect(farKm).toBeGreaterThan(450);
    expect(farKm).toBeLessThan(560);
  });

  it('regroupe les 8 spots de démo en 4 clusters géographiques (rayon 10 km)', () => {
    const clusters = clusterSpots(MOCK_SPOTS);
    expect(clusters).toHaveLength(4);

    const totalSpots = clusters.reduce((sum, c) => sum + c.spots.length, 0);
    expect(totalSpots).toBe(MOCK_SPOTS.length);

    // Hossegor et Seignosse partagent le même cluster
    const landes = clusters.find((c) => c.spots.some((s) => s.id === 'hossegor-la-graviere'));
    expect(landes?.spots.map((s) => s.id)).toContain('seignosse-les-estagnots');

    // Lacanau Centrale et Nord partagent le même cluster
    const lacanau = clusters.find((c) => c.spots.some((s) => s.id === 'lacanau-centrale'));
    expect(lacanau?.spots.map((s) => s.id)).toContain('lacanau-nord');
  });

  it('génère une clé de coordonnées stable arrondie à 2 décimales', () => {
    expect(coordinateKey(43.6735, -1.4428)).toBe('43.67,-1.44');
  });

  it('gère une liste vide sans erreur', () => {
    expect(clusterSpots([])).toEqual([]);
  });
});
