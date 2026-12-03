import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generateMockSessions } from '../mocks/sessions';
import { PRACTICES, PRODUCTS, SYMPTOMS, WASTE_TYPES, type SurfSessionInput } from '../types';
import {
  buildQuickTimeRange,
  computeDurationMin,
  computeTimeRangeFromEnd,
  CROWD_LIMITS,
  formatLocalDate,
  formatMinutesToTime,
  isValidCalendarDate,
  MAX_DURATION_MIN,
  MAX_NOTES_LENGTH,
  MAX_WASTE_COUNT,
  MAX_WATERMAN_LENGTH,
  parseSessionInput,
  parseTimeToMinutes,
  sessionInputSchema,
  sessionInputShape,
} from './session';

function makeValidInput(overrides: Partial<SurfSessionInput> = {}): SurfSessionInput {
  return {
    spotId: 'hossegor-la-graviere',
    waterman: 'Maïa',
    practice: 'surf',
    date: '2026-12-03',
    startTime: '10:00',
    endTime: '11:30',
    durationMin: 90,
    crowd: {
      bathers: 12,
      practitioners: 18,
      fishingBoats: 2,
      leisureBoats: 1,
      sailBoats: 0,
    },
    products: ['creme-solaire', 'creme-hydratante'],
    waste: [
      { type: 'plastique', count: 3 },
      { type: 'megots', count: 5 },
    ],
    symptoms: ['irritation'],
    notes: 'Houle propre 1,4 m, un peu de mousse au bord.',
    ...overrides,
  };
}

describe('utilitaires date et horaires', () => {
  it('valide les dates calendaires réelles et rejette les dates impossibles', () => {
    expect(isValidCalendarDate('2026-12-03')).toBe(true);
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(isValidCalendarDate('2026-04-31')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);
    expect(isValidCalendarDate('1999-12-31')).toBe(false);
    expect(isValidCalendarDate('03/12/2026')).toBe(false);
  });

  it('convertit les heures HH:mm en minutes et inversement', () => {
    expect(parseTimeToMinutes('00:00')).toBe(0);
    expect(parseTimeToMinutes('14:45')).toBe(885);
    expect(parseTimeToMinutes('23:59')).toBe(1439);
    expect(parseTimeToMinutes('24:00')).toBeNull();
    expect(parseTimeToMinutes('9:30')).toBeNull();
    expect(parseTimeToMinutes('12:60')).toBeNull();

    expect(formatMinutesToTime(0)).toBe('00:00');
    expect(formatMinutesToTime(90)).toBe('01:30');
    expect(formatMinutesToTime(-10)).toBe('00:00');
    expect(formatMinutesToTime(2000)).toBe('23:59');
  });

  it('calcule la durée uniquement quand endTime est après startTime', () => {
    expect(computeDurationMin('08:15', '10:00')).toBe(105);
    expect(computeDurationMin('10:00', '10:00')).toBeNull();
    expect(computeDurationMin('11:00', '10:00')).toBeNull();
    expect(computeDurationMin('invalide', '10:00')).toBeNull();
  });

  it('calcule un créneau rapide valide même juste après minuit', () => {
    expect(computeTimeRangeFromEnd('11:30', 90)).toEqual({
      startTime: '10:00',
      endTime: '11:30',
      durationMin: 90,
    });
    expect(computeTimeRangeFromEnd('00:20', 90)).toEqual({
      startTime: '00:00',
      endTime: '01:30',
      durationMin: 90,
    });

    const nightDate = new Date(2026, 11, 4, 0, 15);
    expect(formatLocalDate(nightDate)).toBe('2026-12-04');
    const quick = buildQuickTimeRange(nightDate, 60);
    expect(quick).toEqual({
      date: '2026-12-04',
      startTime: '00:00',
      endTime: '01:00',
      durationMin: 60,
    });
    expect(computeDurationMin(quick.startTime, quick.endTime)).toBe(60);
  });
});

describe('sessionInputSchema — cas valides et compatibilité', () => {
  it('accepte une fiche complète valide et nettoie les espaces', () => {
    const res = parseSessionInput(
      makeValidInput({
        waterman: '  Maïa  ',
        spotId: ' hossegor-la-graviere ',
        notes: '  Eau claire  ',
      }),
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.waterman).toBe('Maïa');
      expect(res.data.spotId).toBe('hossegor-la-graviere');
      expect(res.data.notes).toBe('Eau claire');
    }
  });

  it('accepte une fiche minimale sans produits, déchets, symptômes ni notes', () => {
    const res = parseSessionInput(
      makeValidInput({
        products: [],
        waste: [],
        symptoms: [],
        notes: '   ',
        crowd: { bathers: 0, practitioners: 0, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
      }),
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.notes).toBeUndefined();
    }
  });

  it('accepte toutes les valeurs des énumérations du contrat', () => {
    for (const practice of PRACTICES) {
      expect(sessionInputSchema.safeParse(makeValidInput({ practice })).success).toBe(true);
    }
    expect(
      sessionInputSchema.safeParse(
        makeValidInput({
          products: [...PRODUCTS],
          waste: WASTE_TYPES.map((type) => ({ type, count: 1 })),
          symptoms: [...SYMPTOMS],
        }),
      ).success,
    ).toBe(true);
  });

  it('valide l’ensemble des 60 sessions de démo générées', () => {
    const mocks = generateMockSessions(60);
    for (const { id: _id, source: _source, createdAt: _createdAt, ...input } of mocks) {
      const parsed = sessionInputSchema.safeParse(input);
      expect(parsed.success).toBe(true);
    }
  });

  it('est sérialisable en JSON Schema et expose sessionInputShape pour le serveur MCP', () => {
    expect(Object.keys(sessionInputShape)).toContain('spotId');
    expect(Object.keys(sessionInputShape)).toContain('crowd');
    const jsonSchema = z.toJSONSchema(sessionInputSchema);
    expect(jsonSchema.type).toBe('object');
  });
});

describe('sessionInputSchema — rejets et règles métier', () => {
  it('rejette un spotId ou un waterman vide ou trop long', () => {
    expect(parseSessionInput(makeValidInput({ spotId: '   ' })).success).toBe(false);
    expect(parseSessionInput(makeValidInput({ waterman: '' })).success).toBe(false);
    expect(
      parseSessionInput(makeValidInput({ waterman: 'a'.repeat(MAX_WATERMAN_LENGTH + 1) })).success,
    ).toBe(false);
  });

  it('rejette une date mal formée ou impossible', () => {
    expect(parseSessionInput(makeValidInput({ date: '2026-02-30' })).success).toBe(false);
    expect(parseSessionInput(makeValidInput({ date: '03-12-2026' })).success).toBe(false);
  });

  it('rejette endTime antérieur ou égal à startTime', () => {
    const equalRes = parseSessionInput(
      makeValidInput({ startTime: '10:00', endTime: '10:00', durationMin: 1 }),
    );
    expect(equalRes.success).toBe(false);
    if (!equalRes.success) {
      expect(equalRes.errors.some((e) => e.field === 'endTime')).toBe(true);
    }

    const beforeRes = parseSessionInput(
      makeValidInput({ startTime: '12:00', endTime: '10:30', durationMin: 90 }),
    );
    expect(beforeRes.success).toBe(false);
    if (!beforeRes.success) {
      expect(beforeRes.errors.some((e) => e.field === 'endTime')).toBe(true);
    }
  });

  it('rejette une durée incohérente avec le créneau ou hors bornes', () => {
    const mismatch = parseSessionInput(
      makeValidInput({ startTime: '10:00', endTime: '11:30', durationMin: 60 }),
    );
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.errors.some((e) => e.field === 'durationMin')).toBe(true);
    }

    expect(
      parseSessionInput(
        makeValidInput({
          startTime: '06:00',
          endTime: '18:01',
          durationMin: MAX_DURATION_MIN + 1,
        }),
      ).success,
    ).toBe(false);

    expect(parseSessionInput(makeValidInput({ durationMin: 0 })).success).toBe(false);
    expect(parseSessionInput(makeValidInput({ durationMin: 89.5 })).success).toBe(false);
  });

  it('rejette les compteurs crowd négatifs, non entiers ou au-dessus des plafonds', () => {
    expect(
      parseSessionInput(
        makeValidInput({ crowd: { ...makeValidInput().crowd, bathers: -1 } }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({ crowd: { ...makeValidInput().crowd, bathers: 5000 } }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({
          crowd: { ...makeValidInput().crowd, bathers: CROWD_LIMITS.bathers + 1 },
        }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({
          crowd: { ...makeValidInput().crowd, practitioners: 12.5 },
        }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({
          crowd: { ...makeValidInput().crowd, fishingBoats: CROWD_LIMITS.fishingBoats + 1 },
        }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({
          crowd: { ...makeValidInput().crowd, leisureBoats: CROWD_LIMITS.leisureBoats + 1 },
        }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({
          crowd: { ...makeValidInput().crowd, sailBoats: CROWD_LIMITS.sailBoats + 1 },
        }),
      ).success,
    ).toBe(false);
  });

  it('rejette les valeurs hors énumération et les doublons dans produits, déchets et symptômes', () => {
    expect(
      parseSessionInput({ ...makeValidInput(), practice: 'jet-ski' }).success,
    ).toBe(false);
    expect(
      parseSessionInput({ ...makeValidInput(), products: ['shampooing'] }).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({ products: ['creme-solaire', 'creme-solaire'] }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput({
        ...makeValidInput(),
        waste: [{ type: 'verre', count: 2 }],
      }).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({
          waste: [
            { type: 'plastique', count: 2 },
            { type: 'plastique', count: 3 },
          ],
        }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({ waste: [{ type: 'plastique', count: 0 }] }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput(
        makeValidInput({ waste: [{ type: 'plastique', count: MAX_WASTE_COUNT + 1 }] }),
      ).success,
    ).toBe(false);
    expect(
      parseSessionInput({ ...makeValidInput(), symptoms: ['grippe'] }).success,
    ).toBe(false);
    expect(
      parseSessionInput(makeValidInput({ symptoms: ['otite', 'otite'] })).success,
    ).toBe(false);
  });

  it('rejette les notes de plus de 500 caractères et accepte exactement 500 caractères', () => {
    expect(
      parseSessionInput(makeValidInput({ notes: 'a'.repeat(MAX_NOTES_LENGTH) })).success,
    ).toBe(true);
    const tooLong = parseSessionInput(
      makeValidInput({ notes: 'a'.repeat(MAX_NOTES_LENGTH + 1) }),
    );
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) {
      expect(tooLong.errors[0]?.field).toBe('notes');
    }
  });

  it('renvoie un tableau d’erreurs exploitable pour un payload non-objet', () => {
    const res = parseSessionInput(null);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errors.length).toBeGreaterThan(0);
      expect(res.errors[0]?.field).toBe('session');
    }
  });
});
