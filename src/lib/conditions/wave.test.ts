import { describe, expect, it } from 'vitest';
import { buildWavePath } from './wave';

describe('tracé du rivage', () => {
  it('ferme une bande pleine du haut jusqu’à la ligne de vagues', () => {
    const path = buildWavePath(240, 120, 8, 20);
    expect(path.startsWith('M0 0V20 q30 8 60 0')).toBe(true);
    expect(path.endsWith('V0Z')).toBe(true);
  });

  it('enchaîne deux demi-périodes par période, la première en q', () => {
    const path = buildWavePath(480, 120, 8, 20);
    expect(path.match(/ t60 0/g)).toHaveLength(7);
  });

  it('refuse une largeur qui ne boucle pas sur une demi-largeur', () => {
    expect(() => buildWavePath(360, 120, 8, 20)).toThrow();
    expect(() => buildWavePath(250, 120, 8, 20)).toThrow();
  });
});
