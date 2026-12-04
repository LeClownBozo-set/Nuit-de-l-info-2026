import { describe, expect, it } from 'vitest';
import { SEABED_HINTS, SEABED_LABELS } from './labels';
import { MOCK_SPOTS } from './mocks/spots';
import { SEABEDS } from './types';

describe('fond marin', () => {
  it('a un libellé et une explication pour chaque nature de fond', () => {
    for (const seabed of SEABEDS) {
      expect(SEABED_LABELS[seabed]).toBeTruthy();
      expect(SEABED_HINTS[seabed]).toMatch(/\.$/);
    }
  });

  it('est renseigné pour chaque spot suivi', () => {
    expect(MOCK_SPOTS.every((spot) => spot.seabed && SEABEDS.includes(spot.seabed))).toBe(true);
  });
});
