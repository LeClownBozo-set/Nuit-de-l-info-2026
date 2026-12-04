import { describe, expect, it } from 'vitest';
import { surfScoreLevel, waterTone, waveHeightLevel, wavePeriodLevel, windTone } from './board';

describe('bulletin : niveaux des cases', () => {
  it('classe la hauteur de houle de 1 à 5 avec des seuils inclusifs vers le haut', () => {
    expect(waveHeightLevel(0.2)).toBe(1);
    expect(waveHeightLevel(0.5)).toBe(2);
    expect(waveHeightLevel(1.2)).toBe(3);
    expect(waveHeightLevel(1.6)).toBe(4);
    expect(waveHeightLevel(2.2)).toBe(5);
    expect(waveHeightLevel(4)).toBe(5);
  });

  it('classe la période du clapot à la houle longue', () => {
    expect(wavePeriodLevel(5)).toBe(1);
    expect(wavePeriodLevel(8)).toBe(2);
    expect(wavePeriodLevel(10)).toBe(3);
    expect(wavePeriodLevel(12)).toBe(4);
    expect(wavePeriodLevel(14)).toBe(5);
  });

  it('ramène le score surf sur l’échelle, 0 compris', () => {
    expect(surfScoreLevel(0)).toBe(1);
    expect(surfScoreLevel(1)).toBe(1);
    expect(surfScoreLevel(3)).toBe(3);
    expect(surfScoreLevel(5)).toBe(5);
  });
});

describe('bulletin : tons des cases', () => {
  it('donne le ton du vent selon son orientation', () => {
    expect(windTone('glassy')).toBe('good');
    expect(windTone('offshore')).toBe('good');
    expect(windTone('cross')).toBe('warn');
    expect(windTone('onshore')).toBe('bad');
  });

  it('donne le ton de la qualité d’eau, ou aucun sans score', () => {
    expect(waterTone(null)).toBe('none');
    expect(waterTone(90)).toBe('good');
    expect(waterTone(75)).toBe('good');
    expect(waterTone(60)).toBe('warn');
    expect(waterTone(30)).toBe('bad');
  });
});
