import { describe, expect, it } from 'vitest';
import { DEFAULT_READING, parseReading, readingStyle, stepTextScale } from './reading';

describe('parseReading', () => {
  it('relit des réglages valides', () => {
    expect(parseReading('{"easyRead":true,"textScale":1.3,"highContrast":true}')).toEqual({
      easyRead: true,
      textScale: 1.3,
      highContrast: true,
    });
  });

  it('revient aux valeurs par défaut pour un contenu absent, invalide ou inattendu', () => {
    expect(parseReading(null)).toEqual(DEFAULT_READING);
    expect(parseReading('pas du json')).toEqual(DEFAULT_READING);
    expect(parseReading('{"easyRead":"oui","textScale":4}')).toEqual(DEFAULT_READING);
  });
});

describe('stepTextScale', () => {
  it('passe à la taille suivante sans dépasser les bornes', () => {
    expect(stepTextScale(1, 1)).toBe(1.15);
    expect(stepTextScale(1.3, 1)).toBe(1.3);
    expect(stepTextScale(1.15, -1)).toBe(1);
    expect(stepTextScale(1, -1)).toBe(1);
  });

  it('repart de la taille normale pour une valeur inconnue', () => {
    expect(stepTextScale(2, 1)).toBe(1.15);
  });
});

describe('readingStyle', () => {
  it('ne change rien par défaut', () => {
    expect(readingStyle(DEFAULT_READING)).toEqual({});
  });

  it('agrandit et force le contraste', () => {
    const style = readingStyle({ easyRead: false, textScale: 1.15, highContrast: true }) as Record<string, unknown>;
    expect(style.zoom).toBe(1.15);
    expect(style['--foreground']).toBe('#000000');
    expect(style['--background']).toBe('#ffffff');
  });
});
