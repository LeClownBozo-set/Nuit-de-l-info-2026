import { describe, expect, it } from 'vitest';
import { formatDateTime, formatDay, formatMonth, formatPoints, formatScore } from './format';

describe('formats', () => {
  it('formate une date-heure en français, heure de Paris', () => {
    expect(formatDateTime('2026-12-03T17:30:00.000Z')).toMatch(/3 déc\.? 2026.*18:30/);
    expect(formatDateTime(null)).toBe('inconnue');
  });

  it('formate un jour sans décalage', () => {
    expect(formatDay('2026-12-01')).toMatch(/1 déc\.? 2026/);
  });

  it('formate un mois', () => {
    expect(formatMonth('2026-11')).toMatch(/nov\.? 2026/);
  });

  it('signe les points', () => {
    expect(formatPoints(-12.5)).toBe('−12,5');
    expect(formatPoints(3)).toBe('+3');
    expect(formatPoints(0)).toBe('0');
  });

  it('affiche le score ou données insuffisantes', () => {
    expect(formatScore(82)).toBe('82/100');
    expect(formatScore(null)).toBe('Données insuffisantes');
  });
});
