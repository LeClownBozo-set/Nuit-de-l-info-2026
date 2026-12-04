import { describe, expect, it } from 'vitest';
import { cardNumber, tiltFromPointer } from './cardFace';
import { CASINO_CARDS } from './cards';

describe('inclinaison de la carte', () => {
  it('reste à plat avec le reflet au centre quand le pointeur est au milieu', () => {
    expect(tiltFromPointer(100, 140, 200, 280)).toEqual({ rotateX: 0, rotateY: 0, shineX: 50, shineY: 50 });
  });

  it('penche vers le coin visé, au plus de l’angle maximal', () => {
    expect(tiltFromPointer(0, 0, 200, 280)).toEqual({ rotateX: 10, rotateY: -10, shineX: 0, shineY: 0 });
    expect(tiltFromPointer(200, 280, 200, 280, 6)).toEqual({ rotateX: -6, rotateY: 6, shineX: 100, shineY: 100 });
  });

  it('borne un pointeur sorti de la carte et supporte une carte sans taille', () => {
    expect(tiltFromPointer(-50, 400, 200, 280).rotateY).toBe(-10);
    expect(tiltFromPointer(-50, 400, 200, 280).rotateX).toBe(-10);
    expect(tiltFromPointer(10, 10, 0, 0)).toEqual({ rotateX: 0, rotateY: 0, shineX: 50, shineY: 50 });
  });
});

describe('numéro de carte', () => {
  it('numérote dans l’ordre de l’album, sur deux chiffres', () => {
    expect(cardNumber(CASINO_CARDS[0].id)).toBe(`01/${CASINO_CARDS.length}`);
    expect(cardNumber(CASINO_CARDS[CASINO_CARDS.length - 1].id)).toBe(`${CASINO_CARDS.length}/${CASINO_CARDS.length}`);
  });

  it('affiche un point d’interrogation pour une carte inconnue', () => {
    expect(cardNumber('inconnue')).toBe(`?/${CASINO_CARDS.length}`);
  });
});
