import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_READING, parseReading, readAloud, readingStyle, speechChunks, stepTextScale } from './reading';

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

describe('speechChunks', () => {
  it('lit une phrase ou une ligne par morceau, sans espaces superflus', () => {
    expect(speechChunks('Chaussettes  de sport. Lot de 3 !\n\nTaille 39-42')).toEqual([
      'Chaussettes de sport.',
      'Lot de 3 !',
      'Taille 39-42',
    ]);
  });

  it('coupe une phrase trop longue entre deux mots', () => {
    const chunks = speechChunks('un deux trois quatre cinq', 10);
    expect(chunks).toEqual(['un deux', 'trois', 'quatre', 'cinq']);
    expect(chunks.every((c) => c.length <= 10)).toBe(true);
  });

  it('ne renvoie rien pour un texte vide', () => {
    expect(speechChunks('  \n ')).toEqual([]);
  });
});

describe('readAloud', () => {
  function fakePort() {
    const spoken: string[] = [];
    let onEnd: (() => void) | undefined;
    const port = {
      cancel: vi.fn(),
      speak: (chunk: string, end?: () => void) => {
        spoken.push(chunk);
        if (end) onEnd = end;
      },
    };
    return { port, spoken, finish: () => onEnd?.() };
  }

  it('arrête la lecture en cours puis lit chaque phrase, et prévient à la fin de la dernière', () => {
    const { port, spoken, finish } = fakePort();
    const done = vi.fn();
    expect(readAloud(port, 'Première phrase. Seconde phrase.', done)).toBe(true);
    expect(port.cancel).toHaveBeenCalledOnce();
    expect(spoken).toEqual(['Première phrase.', 'Seconde phrase.']);
    finish();
    expect(done).toHaveBeenCalledOnce();
  });

  it('ne lit rien quand la fiche est vide', () => {
    const { port, spoken } = fakePort();
    expect(readAloud(port, '', vi.fn())).toBe(false);
    expect(spoken).toEqual([]);
  });
});
