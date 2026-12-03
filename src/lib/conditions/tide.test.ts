import { describe, expect, it } from 'vitest';
import { computeNextTide, formatFrenchHour, getTideStatus, parseOpenMeteoTime } from './tide';

describe('tide — calcul de marée depuis sea_level_height_msl', () => {
  it('normalise les dates Open-Meteo avec ou sans suffixe Z', () => {
    expect(parseOpenMeteoTime('2026-12-03T14:00')).toBe(Date.parse('2026-12-03T14:00:00.000Z'));
    expect(parseOpenMeteoTime('2026-12-03T14:00:00Z')).toBe(Date.parse('2026-12-03T14:00:00.000Z'));
    expect(parseOpenMeteoTime('')).toBeNull();
    expect(parseOpenMeteoTime('invalide')).toBeNull();
  });

  it('formate une heure ISO en heure française (Europe/Paris)', () => {
    // En hiver (décembre), UTC+1
    expect(formatFrenchHour('2026-12-03T14:30:00.000Z')).toBe('15h30');
    expect(formatFrenchHour('invalide')).toBe('--h--');
  });

  it('détecte la prochaine pleine mer et la prochaine basse mer sur une sinusoïde', () => {
    const start = Date.parse('2026-12-03T00:00:00.000Z');
    const times: string[] = [];
    const levels: number[] = [];
    // Période de marée ~12.4 h, premier pic vers 3h10 UTC, premier creux vers 9h20 UTC
    for (let h = 0; h < 24; h++) {
      const iso = new Date(start + h * 3_600_000).toISOString().slice(0, 16);
      times.push(iso);
      levels.push(Math.sin((2 * Math.PI * h) / 12.4));
    }

    const now = new Date('2026-12-03T01:00:00.000Z');
    const tide = computeNextTide(times, levels, now);
    expect(tide).toBeDefined();

    const highHour = (Date.parse(tide!.nextHigh) - start) / 3_600_000;
    const lowHour = (Date.parse(tide!.nextLow) - start) / 3_600_000;
    expect(highHour).toBeGreaterThan(2.5);
    expect(highHour).toBeLessThan(3.7);
    expect(lowHour).toBeGreaterThan(8.8);
    expect(lowHour).toBeLessThan(10.0);
  });

  it('gère les plateaux et les valeurs nulles dans la série', () => {
    const times = [
      '2026-12-03T00:00',
      '2026-12-03T01:00',
      '2026-12-03T02:00',
      '2026-12-03T03:00',
      '2026-12-03T04:00',
      '2026-12-03T05:00',
      '2026-12-03T06:00',
      '2026-12-03T07:00',
    ];
    const levels = [0.2, 1.5, 1.5, 0.8, null, -1.2, -1.2, 0.1];
    const tide = computeNextTide(times, levels, new Date('2026-12-03T00:00:00.000Z'));
    expect(tide).toEqual({
      nextHigh: '2026-12-03T01:30:00.000Z',
      nextLow: '2026-12-03T05:30:00.000Z',
    });
  });

  it('renvoie undefined quand les données sont insuffisantes ou plates', () => {
    expect(computeNextTide([], undefined)).toBeUndefined();
    expect(computeNextTide(['2026-12-03T00:00', '2026-12-03T01:00'], [1, 2])).toBeUndefined();
    expect(
      computeNextTide(['2026-12-03T00:00', '2026-12-03T01:00', '2026-12-03T02:00'], [1, 1, 1]),
    ).toBeUndefined();
  });

  it('indique marée montante ou descendante selon le prochain extrême', () => {
    const now = new Date('2026-12-03T12:00:00.000Z');
    const rising = getTideStatus(
      { nextHigh: '2026-12-03T14:30:00.000Z', nextLow: '2026-12-03T20:45:00.000Z' },
      now,
    );
    expect(rising.trend).toBe('rising');
    expect(rising.label).toBe('Marée montante');
    expect(rising.nextEventLabel).toBe('Pleine mer à 15h30');

    const falling = getTideStatus(
      { nextHigh: '2026-12-03T19:00:00.000Z', nextLow: '2026-12-03T13:15:00.000Z' },
      now,
    );
    expect(falling.trend).toBe('falling');
    expect(falling.label).toBe('Marée descendante');
    expect(falling.nextEventLabel).toBe('Basse mer à 14h15');

    expect(getTideStatus(undefined, now).trend).toBe('unknown');
    expect(getTideStatus({ nextHigh: 'bad', nextLow: 'bad' }, now).trend).toBe('unknown');
  });
});
