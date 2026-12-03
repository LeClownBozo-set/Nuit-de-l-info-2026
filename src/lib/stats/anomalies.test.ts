import { describe, expect, it } from 'vitest';
import { generateMockSessions } from '../mocks/sessions';
import {
  applyCorrections,
  detectAnomalies,
  detectDuplicates,
  detectInconsistent,
  detectMissingWeather,
  inconsistencyReasons,
  isDuplicateOf,
  timeToMinutes,
} from './anomalies';
import { cleanSession, cleanSessions, dryConditions, NOW } from './fixtures';

const crowd = { bathers: 0, practitioners: 0, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 };

describe('doublons', () => {
  const original = cleanSession({ id: 'a', waterman: 'Maïa', createdAt: '2026-12-03T12:00:00.000Z' });
  const copy = cleanSession({ id: 'b', waterman: ' maïa ', startTime: '10:15', endTime: '11:45', createdAt: '2026-12-03T12:01:00.000Z' });

  it('reconnaît même waterman, même spot, même créneau', () => {
    expect(isDuplicateOf(original, copy)).toBe(true);
    expect(isDuplicateOf(original, original)).toBe(false);
    expect(isDuplicateOf(original, { ...copy, spotId: 'autre' })).toBe(false);
    expect(isDuplicateOf(original, { ...copy, date: '2026-12-02' })).toBe(false);
    expect(isDuplicateOf(original, { ...copy, waterman: 'Lucas' })).toBe(false);
    expect(isDuplicateOf(original, { ...copy, startTime: '11:30', endTime: '12:30' })).toBe(false);
  });

  it('garde la première fiche reçue et retire les copies', () => {
    const third = { ...copy, id: 'c', createdAt: '2026-12-03T12:02:00.000Z' };
    const [anomaly] = detectDuplicates([third, copy, original]);
    expect(anomaly.kind).toBe('duplicate');
    expect(anomaly.sessionIds).toEqual(['a', 'b', 'c']);
    expect(anomaly.excludeIds).toEqual(['b', 'c']);
    expect(anomaly.message).toContain('3 fois');
    expect(anomaly.correction).toContain('les 2 copies');
  });

  it('formule la correction au singulier pour une seule copie', () => {
    expect(detectDuplicates([original, copy])[0].correction).toContain('la copie');
  });

  it('ne signale rien sur des fiches distinctes', () => {
    expect(detectDuplicates(cleanSessions(5))).toEqual([]);
  });
});

describe('relevés incohérents', () => {
  it('accepte un relevé plausible', () => {
    expect(inconsistencyReasons(cleanSession(), NOW)).toEqual([]);
  });

  it.each([
    [{ durationMin: -30 }, 'négative'],
    [{ durationMin: 800, startTime: '06:00', endTime: '19:20' }, 'plus de 12 h'],
    [{ startTime: '12:00', endTime: '11:00', durationMin: 60 }, 'avant le début'],
    [{ durationMin: 30 }, 'différente du créneau'],
    [{ crowd: { ...crowd, bathers: -1 } }, 'négative'],
    [{ crowd: { ...crowd, bathers: 1500, practitioners: 600 } }, '2100 personnes'],
    [{ crowd: { ...crowd, fishingBoats: 400 } }, '400 bateaux'],
    [{ waste: [{ type: 'plastique' as const, count: 9999 }] }, '9999 déchets'],
    [{ date: '2027-01-01' }, 'date future'],
  ])('détecte %o', (over, expected) => {
    expect(inconsistencyReasons(cleanSession(over), NOW).join(' ')).toContain(expected);
  });

  it('crée une anomalie qui exclut la fiche', () => {
    const bad = cleanSession({ id: 'bad', durationMin: -45, crowd: { ...crowd, fishingBoats: 400 } });
    const [anomaly] = detectInconsistent([bad, ...cleanSessions(2)], NOW);
    expect(anomaly).toMatchObject({ kind: 'inconsistent', sessionIds: ['bad'], excludeIds: ['bad'] });
    expect(anomaly.message).toContain('400 bateaux');
  });
});

describe('météo manquante', () => {
  it('ne signale rien quand la pluie est connue', () => {
    expect(detectMissingWeather(dryConditions())).toEqual([]);
  });

  it('signale une pluie absente ou des conditions absentes', () => {
    expect(detectMissingWeather(dryConditions({ rainMm24h: null }))[0].message).toContain('pluie');
    expect(detectMissingWeather(null)[0].message).toContain('Aucune');
  });
});

describe('detectAnomalies et applyCorrections', () => {
  it('combine les trois détecteurs puis applique les corrections', () => {
    const base = cleanSessions(3);
    const dup = { ...base[0], id: 'dup', createdAt: '2026-12-03T23:00:00.000Z' };
    const bad = cleanSession({ id: 'bad', waterman: 'X', durationMin: -10 });
    const anomalies = detectAnomalies([...base, dup, bad], null, NOW);
    expect(anomalies.map((a) => a.kind)).toEqual(['duplicate', 'missing-weather', 'inconsistent']);
    expect(applyCorrections([...base, dup, bad], anomalies).map((s) => s.id)).toEqual(['c-1', 'c-2', 'c-3']);
  });

  it('ne trouve aucune incohérence dans les données de démo', () => {
    const mocks = generateMockSessions();
    expect(detectInconsistent(mocks, new Date('2026-12-03T23:00:00Z'))).toEqual([]);
  });

  it('convertit HH:mm en minutes', () => {
    expect(timeToMinutes('07:45')).toBe(465);
  });
});
