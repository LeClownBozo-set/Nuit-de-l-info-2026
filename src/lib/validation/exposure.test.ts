import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import type { SurfSession } from '../types';
import {
  computeExposureSummary,
  computeMonthlyExposureMin,
  computeTopSpots,
  computeTotalExposureMin,
  formatDuration,
  getMonthKey,
  isOffSeasonSessionDate,
  isSameMonth,
} from './exposure';

function makeSession(overrides: Partial<SurfSession> = {}): SurfSession {
  return {
    id: 's-1',
    spotId: 'hossegor-la-graviere',
    waterman: 'Maïa',
    practice: 'surf',
    date: '2026-12-03',
    startTime: '10:00',
    endTime: '11:30',
    durationMin: 90,
    crowd: { bathers: 5, practitioners: 10, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
    products: [],
    waste: [],
    symptoms: [],
    source: 'form',
    createdAt: '2026-12-03T11:35:00.000Z',
    ...overrides,
  };
}

describe('formatDuration', () => {
  it('formate les durées nulles, en minutes, heures pleines et mixtes', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(-15)).toBe('0 min');
    expect(formatDuration(Number.NaN)).toBe('0 min');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(90)).toBe('1 h 30');
    expect(formatDuration(125)).toBe('2 h 05');
  });
});

describe('dates et filtrage mensuel', () => {
  it('extrait le mois YYYY-MM et compare les dates', () => {
    const ref = new Date(2026, 11, 3, 12, 0);
    expect(getMonthKey(ref)).toBe('2026-12');
    expect(getMonthKey('2026-11-18')).toBe('2026-11');
    expect(isSameMonth('2026-12-01', ref)).toBe(true);
    expect(isSameMonth('2026-11-30', ref)).toBe(false);
    expect(isSameMonth('2026-12-03', 'invalide')).toBe(false);
  });

  it('distingue correctement la pratique hors saison (octobre à mai)', () => {
    expect(isOffSeasonSessionDate('2026-12-03')).toBe(true);
    expect(isOffSeasonSessionDate('2026-01-15')).toBe(true);
    expect(isOffSeasonSessionDate('2026-05-31')).toBe(true);
    expect(isOffSeasonSessionDate('2026-06-01')).toBe(false);
    expect(isOffSeasonSessionDate('2026-09-30')).toBe(false);
    expect(isOffSeasonSessionDate('2026-10-01')).toBe(true);
    expect(isOffSeasonSessionDate('invalide')).toBe(false);
  });
});

describe('calculs de cumul et classement des spots', () => {
  const sessions: SurfSession[] = [
    makeSession({ id: 's-1', spotId: 'hossegor-la-graviere', date: '2026-12-03', durationMin: 90 }),
    makeSession({ id: 's-2', spotId: 'hossegor-la-graviere', date: '2026-12-01', durationMin: 60 }),
    makeSession({ id: 's-3', spotId: 'biarritz-cote-des-basques', date: '2026-11-20', durationMin: 120 }),
    makeSession({ id: 's-4', spotId: 'anglet-les-cavaliers', date: '2026-07-14', durationMin: 45 }),
  ];

  it('cumule le temps total et le temps du mois courant', () => {
    expect(computeTotalExposureMin(sessions)).toBe(315);
    expect(computeMonthlyExposureMin(sessions, '2026-12-03')).toBe(150);
    expect(computeMonthlyExposureMin(sessions, '2026-11-01')).toBe(120);
    expect(computeMonthlyExposureMin(sessions, '2026-10-01')).toBe(0);
  });

  it('classe les spots les plus fréquentés par nombre de sessions puis durée', () => {
    const top = computeTopSpots(sessions, MOCK_SPOTS);
    expect(top).toHaveLength(3);
    expect(top[0]).toEqual({
      spotId: 'hossegor-la-graviere',
      name: 'La Gravière',
      city: 'Hossegor',
      sessionsCount: 2,
      totalDurationMin: 150,
    });
    expect(top[1]?.spotId).toBe('biarritz-cote-des-basques');
    expect(top[2]?.spotId).toBe('anglet-les-cavaliers');
  });

  it('gère un spot inconnu et le cas vide sans erreur', () => {
    const unknown = computeTopSpots([makeSession({ spotId: 'spot-secret' })], MOCK_SPOTS);
    expect(unknown[0]?.name).toBe('spot-secret');
    expect(unknown[0]?.city).toBe('');

    const emptySummary = computeExposureSummary([], MOCK_SPOTS, '2026-12-03');
    expect(emptySummary).toEqual({
      sessionsCount: 0,
      totalDurationMin: 0,
      monthlySessionsCount: 0,
      monthlyDurationMin: 0,
      offSeasonSessionsCount: 0,
      topSpots: [],
      lastSessionDate: null,
    });
  });

  it('produit une synthèse complète d’exposition', () => {
    const summary = computeExposureSummary(sessions, MOCK_SPOTS, '2026-12-03');
    expect(summary.sessionsCount).toBe(4);
    expect(summary.totalDurationMin).toBe(315);
    expect(summary.monthlySessionsCount).toBe(2);
    expect(summary.monthlyDurationMin).toBe(150);
    expect(summary.offSeasonSessionsCount).toBe(3);
    expect(summary.lastSessionDate).toBe('2026-12-03');
    expect(summary.topSpots[0]?.spotId).toBe('hossegor-la-graviere');
  });
});
