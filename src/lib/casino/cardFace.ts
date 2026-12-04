import { CASINO_CARDS, type CasinoCard } from './cards';

/** Inclinaison d'une carte sous le pointeur, en degrés, et position du reflet en pourcentage. */
export interface CardTilt {
  rotateX: number;
  rotateY: number;
  shineX: number;
  shineY: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Le bord de la carte sous le pointeur s'enfonce, comme une carte tenue en main ;
 * le reflet suit le pointeur. (x, y) sont relatifs au coin haut-gauche de la carte.
 */
export function tiltFromPointer(x: number, y: number, width: number, height: number, maxDeg = 10): CardTilt {
  const px = width > 0 ? clamp01(x / width) : 0.5;
  const py = height > 0 ? clamp01(y / height) : 0.5;
  return {
    rotateX: round2((0.5 - py) * 2 * maxDeg) || 0,
    rotateY: round2((px - 0.5) * 2 * maxDeg) || 0,
    shineX: round2(px * 100),
    shineY: round2(py * 100),
  };
}

/** Numéro imprimé sur la carte, comme dans un album : « 03/18 ». */
export function cardNumber(cardId: string, cards: readonly CasinoCard[] = CASINO_CARDS): string {
  const index = cards.findIndex((card) => card.id === cardId);
  const width = String(cards.length).length;
  const position = index === -1 ? '?' : String(index + 1).padStart(width, '0');
  return `${position}/${cards.length}`;
}
