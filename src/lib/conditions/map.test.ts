import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import { buildCoastMapGeometry, MAP_HEIGHT, MAP_WIDTH, projectAtlanticCoord, spreadLabelY } from './map';

describe('map — projection SVG de la côte atlantique', () => {
  it('projette les spots du nord (La Torche) plus haut que ceux du sud (Guéthary)', () => {
    const laTorche = MOCK_SPOTS.find((s) => s.id === 'plomeur-la-torche')!;
    const guethary = MOCK_SPOTS.find((s) => s.id === 'guethary-parlementia')!;

    const pNorth = projectAtlanticCoord(laTorche.lat, laTorche.lon);
    const pSouth = projectAtlanticCoord(guethary.lat, guethary.lon);

    expect(pNorth.y).toBeLessThan(pSouth.y);
    expect(pNorth.x).toBeLessThan(pSouth.x);
    expect(pNorth.x).toBeGreaterThanOrEqual(0);
    expect(pSouth.y).toBeLessThanOrEqual(MAP_HEIGHT);
  });

  it('écarte verticalement les étiquettes proches d’au moins minGap pixels', () => {
    const placed = spreadLabelY([300, 302, 305, 308], 20, 20, 400);
    const sorted = [...placed].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(19.9);
    }
  });

  it('construit le tracé côtier et les 8 marqueurs des spots de démo', () => {
    const geom = buildCoastMapGeometry(MOCK_SPOTS);
    expect(geom.width).toBe(MAP_WIDTH);
    expect(geom.height).toBe(MAP_HEIGHT);
    expect(geom.coastlinePath.startsWith('M')).toBe(true);
    expect(geom.landPath.endsWith('Z')).toBe(true);
    expect(geom.pins).toHaveLength(8);
  });
});
