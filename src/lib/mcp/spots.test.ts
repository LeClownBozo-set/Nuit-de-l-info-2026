import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import type { Conditions, SurfSession } from '../types';
import { buildSessionCandidate, findZoneSpots, recommendSurfSpots, resolveSpot } from './spots';

function makeCond(spotId: string, over: Partial<Conditions> = {}): Conditions {
  return {
    spotId,
    at: '2026-12-04T08:00:00.000Z',
    waveHeightM: 1.2,
    wavePeriodS: 12,
    waveDirDeg: 280,
    windKmh: 10,
    windDirDeg: 95,
    seaTempC: 14,
    rainMm24h: 0,
    origin: 'mock',
    ...over,
  };
}

function makeSess(spotId: string, over: Partial<SurfSession> = {}): SurfSession {
  return {
    id: `s-${Math.random()}`,
    spotId,
    waterman: 'Alice',
    practice: 'surf',
    date: '2026-12-03',
    startTime: '08:00',
    endTime: '09:30',
    durationMin: 90,
    crowd: { bathers: 2, practitioners: 10, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
    products: [],
    waste: [],
    symptoms: [],
    source: 'form',
    createdAt: '2026-12-03T10:00:00.000Z',
    ...over,
  };
}

describe('resolveSpot & findZoneSpots', () => {
  it('résout un id exact, un nom approximatif ou signale une ambiguïté', () => {
    expect(resolveSpot('hossegor-la-graviere', MOCK_SPOTS)).toMatchObject({
      status: 'found',
      spot: { id: 'hossegor-la-graviere' },
    });
    expect(resolveSpot('la graviere', MOCK_SPOTS)).toMatchObject({
      status: 'found',
      spot: { id: 'hossegor-la-graviere' },
    });
    expect(resolveSpot('Côte des Basques', MOCK_SPOTS)).toMatchObject({
      status: 'found',
      spot: { id: 'biarritz-cote-des-basques' },
    });
    expect(resolveSpot('Lacanau', MOCK_SPOTS)).toMatchObject({
      status: 'ambiguous',
    });
    expect(resolveSpot('Atlantide', MOCK_SPOTS)).toEqual({ status: 'not_found' });
  });

  it('filtre les spots par zone géographique', () => {
    const landes = findZoneSpots('Landes', MOCK_SPOTS);
    expect(landes.map((s) => s.id)).toEqual(['hossegor-la-graviere', 'seignosse-les-estagnots']);
    const basque = findZoneSpots('Pays Basque', MOCK_SPOTS);
    expect(basque).toHaveLength(3);
  });
});

describe('buildSessionCandidate', () => {
  it('normalise un débrief dicté en langage naturel et le valide avec sessionInputSchema', () => {
    const now = new Date('2026-12-04T10:30:00');
    const res = buildSessionCandidate(
      {
        spot: 'Hossegor',
        durationMin: 90,
        crowd: { bathers: 20, fishingBoats: 2 },
        products: ['creme-solaire'],
        waste: [{ type: 'plastique', count: 3 }],
      },
      MOCK_SPOTS,
      now,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.sessionInput).toMatchObject({
      spotId: 'hossegor-la-graviere',
      date: '2026-12-04',
      startTime: '09:00',
      endTime: '10:30',
      durationMin: 90,
      products: ['creme-solaire'],
      waste: [{ type: 'plastique', count: 3 }],
    });
  });

  it('refuse un spot ambigu ou des horaires incohérents', () => {
    const amb = buildSessionCandidate({ spot: 'Lacanau', durationMin: 60 }, MOCK_SPOTS);
    expect(amb.ok).toBe(false);

    const badTime = buildSessionCandidate(
      { spot: 'Hossegor', startTime: '12:00', endTime: '11:00' },
      MOCK_SPOTS,
    );
    expect(badTime.ok).toBe(false);
  });
});

describe('recommendSurfSpots', () => {
  it('recommande un spot sain et déconseille celui avec symptômes après pluie', () => {
    const now = new Date('2026-12-04T10:00:00Z');
    const subset = MOCK_SPOTS.slice(0, 2);
    const conditions = new Map<string, Conditions>([
      ['biarritz-cote-des-basques', makeCond('biarritz-cote-des-basques', { rainMm24h: 0 })],
      ['anglet-les-cavaliers', makeCond('anglet-les-cavaliers', { rainMm24h: 12 })],
    ]);
    const sessions = new Map<string, SurfSession[]>([
      ['biarritz-cote-des-basques', [makeSess('biarritz-cote-des-basques'), makeSess('biarritz-cote-des-basques', { id: 'b2', date: '2026-12-02' }), makeSess('biarritz-cote-des-basques', { id: 'b3', date: '2026-12-01' })]],
      [
        'anglet-les-cavaliers',
        [
          makeSess('anglet-les-cavaliers', { id: 'a1', symptoms: ['gastro'], createdAt: '2026-12-03T11:00:00.000Z' }),
          makeSess('anglet-les-cavaliers', { id: 'a2', symptoms: ['gastro'], date: '2026-12-02', createdAt: '2026-12-02T11:00:00.000Z' }),
          makeSess('anglet-les-cavaliers', { id: 'a3', symptoms: ['otite'], date: '2026-12-01', createdAt: '2026-12-01T11:00:00.000Z' }),
        ],
      ],
    ]);

    const result = recommendSurfSpots(subset, conditions, sessions, { position: 'Biarritz', level: 'intermediaire' }, now);
    expect(result.recommended?.spot.id).toBe('biarritz-cote-des-basques');
    expect(result.avoid?.spot.id).toBe('anglet-les-cavaliers');
    expect(result.summary).toContain('Va à Côte des Basques');
    expect(result.summary).toContain('évite Les Cavaliers');
    expect(result.summary).toContain('après la pluie');
  });
});
