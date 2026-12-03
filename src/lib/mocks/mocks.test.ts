import { describe, expect, it } from 'vitest';
import { generateMockSessions, minutesToTime, mockConditions, MOCK_SPOTS, pick, pickInt, seededRandom } from './index';

describe('mocks', () => {
  it('générateur déterministe et borné', () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    const values = Array.from({ length: 20 }, () => a());
    expect(values).toEqual(Array.from({ length: 20 }, () => b()));
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
    expect(seededRandom(0)()).toBeGreaterThanOrEqual(0);
  });

  it('pick et pickInt restent dans les bornes', () => {
    const r = seededRandom(3);
    for (let i = 0; i < 50; i++) {
      const n = pickInt(r, 2, 4);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(4);
      expect(['x', 'y']).toContain(pick(r, ['x', 'y']));
    }
  });

  it('formate les minutes en HH:mm', () => {
    expect(minutesToTime(605)).toBe('10:05');
    expect(minutesToTime(24 * 60 + 30)).toBe('00:30');
  });

  it('sessions cohérentes', () => {
    const sessions = generateMockSessions(30);
    expect(sessions).toHaveLength(30);
    for (const s of sessions) {
      expect(MOCK_SPOTS.some((spot) => spot.id === s.spotId)).toBe(true);
      expect(s.durationMin).toBeGreaterThan(0);
      expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('conditions stables pour une même heure', () => {
    const spot = MOCK_SPOTS[0];
    const at = new Date('2026-12-03T10:20:00Z');
    expect(mockConditions(spot, at)).toEqual(mockConditions(spot, new Date('2026-12-03T10:45:00Z')));
    expect(mockConditions(spot, at).origin).toBe('mock');
  });
});
