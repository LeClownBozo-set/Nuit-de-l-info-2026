import { describe, expect, it } from 'vitest';
import {
  durationBetween,
  formatDuration,
  isRealDate,
  minutesToTime,
  timeToMinutes,
  toLocalDate,
  toLocalTime,
} from './time';

describe('timeToMinutes / minutesToTime', () => {
  it('convertit dans les deux sens', () => {
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('09:30')).toBe(570);
    expect(minutesToTime(570)).toBe('09:30');
  });

  it('replie sur 24 h, y compris en négatif', () => {
    expect(minutesToTime(24 * 60 + 5)).toBe('00:05');
    expect(minutesToTime(-30)).toBe('23:30');
  });
});

describe('durationBetween', () => {
  it('calcule l’écart en minutes', () => {
    expect(durationBetween('08:15', '09:45')).toBe(90);
  });

  it('est négatif si la fin précède le début', () => {
    expect(durationBetween('10:00', '09:00')).toBe(-60);
  });
});

describe('isRealDate', () => {
  it.each(['2026-12-03', '2024-02-29'])('accepte %s', (d) => {
    expect(isRealDate(d)).toBe(true);
  });

  it.each(['2026-02-30', '2025-02-29', '2026-13-01', '03/12/2026', ''])('refuse %s', (d) => {
    expect(isRealDate(d)).toBe(false);
  });
});

describe('toLocalDate / toLocalTime', () => {
  it('formate une date locale', () => {
    const d = new Date(2026, 11, 3, 7, 5);
    expect(toLocalDate(d)).toBe('2026-12-03');
    expect(toLocalTime(d)).toBe('07:05');
  });
});

describe('formatDuration', () => {
  it.each([
    [45, '45 min'],
    [60, '1 h'],
    [90, '1 h 30'],
    [125, '2 h 05'],
  ])('%i min → %s', (min, label) => {
    expect(formatDuration(min)).toBe(label);
  });
});
