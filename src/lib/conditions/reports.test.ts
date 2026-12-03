import { describe, expect, it } from 'vitest';
import type { SurfSession } from '../types';
import { formatFrenchDate, summarizeSpotReports } from './reports';

const NOW = new Date('2026-12-03T12:00:00.000Z');

function makeSession(overrides: Partial<SurfSession> = {}): SurfSession {
  return {
    id: 's-1',
    spotId: 'hossegor-la-graviere',
    waterman: 'Maïa',
    practice: 'surf',
    date: '2026-12-01',
    startTime: '09:00',
    endTime: '10:30',
    durationMin: 90,
    crowd: { bathers: 0, practitioners: 10, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
    products: ['creme-solaire'],
    waste: [],
    symptoms: [],
    source: 'form',
    createdAt: '2026-12-01T10:30:00.000Z',
    ...overrides,
  };
}

describe('reports — agrégation des derniers signalements Surfrider', () => {
  it('formate les dates YYYY-MM-DD et ISO en français', () => {
    expect(formatFrenchDate('2026-12-03')).toContain('2026');
    expect(formatFrenchDate('2026-12-03')).toContain('3');
    expect(formatFrenchDate('date-invalide')).toBe('date-invalide');
  });

  it('déclenche une alerte en présence de symptômes ou de déchets sensibles récents', () => {
    const sessions = [
      makeSession({
        id: 's-recent',
        createdAt: '2026-12-02T14:00:00.000Z',
        waste: [{ type: 'dechet-sanitaire', count: 2 }],
        symptoms: ['otite'],
        notes: 'Odeur suspecte près de la sortie du courant',
      }),
      makeSession({
        id: 's-old',
        date: '2026-10-01',
        createdAt: '2026-10-01T10:00:00.000Z',
        symptoms: ['gastro'],
      }),
    ];

    const summary = summarizeSpotReports(sessions, NOW);
    expect(summary.hasAlert).toBe(true);
    expect(summary.recentSymptomsCount).toBe(1);
    expect(summary.hazardousWasteCount).toBe(2);
    expect(summary.alertHeadline).toContain('symptôme');
    expect(summary.recentReports).toHaveLength(2);
    expect(summary.recentReports[0].id).toBe('s-recent');
    expect(summary.recentReports[0].isRecent).toBe(true);
    expect(summary.recentReports[1].isRecent).toBe(false);
  });

  it('ne lève aucune alerte quand seuls des déchets courants sans symptôme sont signalés', () => {
    const summary = summarizeSpotReports(
      [
        makeSession({
          id: 's-clean',
          waste: [{ type: 'megots', count: 3 }],
          symptoms: [],
        }),
      ],
      NOW,
    );
    expect(summary.hasAlert).toBe(false);
    expect(summary.alertHeadline).toBeNull();
    expect(summary.recentWasteCount).toBe(3);
    expect(summary.recentReports).toHaveLength(1);
  });

  it('gère les alertes symptômes seuls ou hydrocarbures seuls et respecte maxReports', () => {
    const symptomOnly = summarizeSpotReports([makeSession({ symptoms: ['irritation', 'otite'] })], NOW);
    expect(symptomOnly.alertHeadline).toContain('2 symptômes');

    const hazardOnly = summarizeSpotReports(
      [makeSession({ waste: [{ type: 'hydrocarbures', count: 1 }] })],
      NOW,
    );
    expect(hazardOnly.alertHeadline).toContain('hydrocarbure');

    const many = Array.from({ length: 8 }, (_, i) =>
      makeSession({ id: `s-${i}`, notes: `note ${i}`, createdAt: `2026-12-0${(i % 3) + 1}T10:00:00.000Z` }),
    );
    expect(summarizeSpotReports(many, NOW, 3).recentReports).toHaveLength(3);
  });
});
