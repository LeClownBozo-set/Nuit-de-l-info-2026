import { describe, expect, it } from 'vitest';
import type { Conditions } from '../types';
import {
  angularDiffDeg,
  classifyWaterQuality,
  classifyWindOrientation,
  computeSurfScore,
  degreesToCardinal,
  normalizeDeg,
} from './scoring';

const BASE: Conditions = {
  spotId: 'hossegor-la-graviere',
  at: '2026-12-03T12:00:00.000Z',
  waveHeightM: 1.5,
  wavePeriodS: 13,
  waveDirDeg: 290,
  windKmh: 10,
  windDirDeg: 110,
  seaTempC: 14,
  rainMm24h: 0,
  origin: 'live',
};

describe('scoring — orientations, score « ça rentre ? » et qualité de l’eau', () => {
  it('normalise les angles et convertit en points cardinaux français', () => {
    expect(normalizeDeg(-30)).toBe(330);
    expect(normalizeDeg(725)).toBe(5);
    expect(normalizeDeg(Number.NaN)).toBe(0);
    expect(angularDiffDeg(350, 10)).toBe(20);
    expect(angularDiffDeg(290, 110)).toBe(180);

    expect(degreesToCardinal(0)).toBe('N');
    expect(degreesToCardinal(90)).toBe('E');
    expect(degreesToCardinal(180)).toBe('S');
    expect(degreesToCardinal(270)).toBe('O');
    expect(degreesToCardinal(315)).toBe('NO');
  });

  it('classe correctement le vent en glassy, offshore, side-shore ou onshore', () => {
    expect(classifyWindOrientation(5, 290, 290).orientation).toBe('glassy');
    expect(classifyWindOrientation(15, 110, 290).orientation).toBe('offshore');
    expect(classifyWindOrientation(18, 200, 290).orientation).toBe('cross');
    expect(classifyWindOrientation(22, 285, 290).orientation).toBe('onshore');
  });

  it('calcule un score 5/5 (Épique) pour une belle houle longue et offshore', () => {
    const res = computeSurfScore(BASE);
    expect(res.score).toBe(5);
    expect(res.label).toBe('Épique');
    expect(res.windOrientation).toBe('offshore');
    expect(res.factors).toHaveLength(3);
  });

  it('plafonne le score à 0 (Flat) sous 0,3 m même avec vent offshore', () => {
    const flat = computeSurfScore({ ...BASE, waveHeightM: 0.2, windKmh: 5 });
    expect(flat.score).toBe(0);
    expect(flat.label).toBe('Flat');
  });

  it('pénalise le clapot court et le vent onshore fort', () => {
    const choppy = computeSurfScore({
      ...BASE,
      waveHeightM: 0.7,
      wavePeriodS: 6,
      windKmh: 28,
      windDirDeg: 290,
    });
    expect(choppy.score).toBeLessThanOrEqual(2);
    expect(choppy.windOrientation).toBe('onshore');
  });

  it('gère les grosses houles (> 3 m) et vents side-shore', () => {
    const heavy = computeSurfScore({
      ...BASE,
      waveHeightM: 3.4,
      wavePeriodS: 10,
      windKmh: 22,
      windDirDeg: 200,
    });
    expect(heavy.score).toBeGreaterThanOrEqual(1);
    expect(heavy.score).toBeLessThanOrEqual(4);
    expect(heavy.windOrientation).toBe('cross');
  });

  it('classe la qualité de l’eau en 4 niveaux cohérents', () => {
    expect(classifyWaterQuality(null).tone).toBe('neutral');
    expect(classifyWaterQuality(88).tone).toBe('ok');
    expect(classifyWaterQuality(62).tone).toBe('warn');
    expect(classifyWaterQuality(35).tone).toBe('danger');
  });
});
