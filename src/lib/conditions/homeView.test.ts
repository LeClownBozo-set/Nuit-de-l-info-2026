import { describe, expect, it } from 'vitest';
import { mockConditions } from '../mocks/conditions';
import { generateMockSessions } from '../mocks/sessions';
import { MOCK_SPOTS } from '../mocks/spots';
import type { Conditions } from '../types';
import { buildSpotsOverview, filterAndSortSpots, pickFeaturedSpot } from './homeView';

const NOW = new Date('2026-12-03T12:00:00.000Z');

function makeConditionsMap(): Map<string, Conditions> {
  const map = new Map<string, Conditions>();
  for (const spot of MOCK_SPOTS) {
    map.set(spot.id, mockConditions(spot, NOW));
  }
  return map;
}

describe('homeView — agrégation, recherche et tri de l’accueil', () => {
  const sessions = generateMockSessions(60, NOW, 42);
  const overviews = buildSpotsOverview(MOCK_SPOTS, sessions, makeConditionsMap(), NOW);

  it('construit un résumé complet pour chacun des 8 spots', () => {
    expect(overviews).toHaveLength(8);
    for (const item of overviews) {
      expect(item.surfScore.score).toBeGreaterThanOrEqual(0);
      expect(item.surfScore.score).toBeLessThanOrEqual(5);
      expect(item.stats.spotId).toBe(item.spot.id);
    }
  });

  it('filtre par nom ou ville sans tenir compte de la casse ni des accents', () => {
    const guethary = filterAndSortSpots(overviews, 'guethary', 'surf');
    expect(guethary).toHaveLength(1);
    expect(guethary[0].spot.id).toBe('guethary-parlementia');

    const lacanau = filterAndSortSpots(overviews, 'Lacanau', 'north-south');
    expect(lacanau).toHaveLength(2);
    expect(lacanau[0].spot.lat).toBeGreaterThan(lacanau[1].spot.lat);
  });

  it('trie par qualité d’eau décroissante ou par score surf décroissant', () => {
    const bySurf = filterAndSortSpots(overviews, '', 'surf');
    for (let i = 1; i < bySurf.length; i++) {
      expect(bySurf[i - 1].surfScore.score).toBeGreaterThanOrEqual(bySurf[i].surfScore.score);
    }

    const byWater = filterAndSortSpots(overviews, '', 'water');
    for (let i = 1; i < byWater.length; i++) {
      const prev = byWater[i - 1].stats.waterQualityScore ?? -1;
      const next = byWater[i].stats.waterQualityScore ?? -1;
      expect(prev).toBeGreaterThanOrEqual(next);
    }
  });

  it('choisit un spot mis en avant cohérent et gère une liste vide', () => {
    const best = pickFeaturedSpot(overviews);
    expect(best).not.toBeNull();
    const maxScore = Math.max(...overviews.map((o) => o.surfScore.score));
    expect(best!.surfScore.score).toBe(maxScore);

    expect(pickFeaturedSpot([])).toBeNull();
  });
});
