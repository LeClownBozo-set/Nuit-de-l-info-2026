import { describe, expect, it } from 'vitest';
import { generateMockSessions } from '../mocks/sessions';
import type { SurfSessionInput } from '../types';
import { CROWD_LIMITS, MAX_NOTES_LENGTH, parseSessionInput, sessionInputSchema } from './session';

function validInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const base: SurfSessionInput = {
    spotId: 'biarritz-grande-plage',
    waterman: 'Maïa',
    practice: 'surf',
    date: '2026-12-03',
    startTime: '08:00',
    endTime: '09:30',
    durationMin: 90,
    crowd: { bathers: 3, practitioners: 12, fishingBoats: 0, leisureBoats: 1, sailBoats: 0 },
    products: ['creme-solaire'],
    waste: [{ type: 'plastique', count: 2 }],
    symptoms: [],
    notes: 'Eau trouble après la pluie',
  };
  return { ...base, ...overrides };
}

function issuesOf(raw: unknown): string[] {
  const result = parseSessionInput(raw);
  return result.ok ? [] : result.issues.map((i) => i.path);
}

describe('sessionInputSchema : cas valides', () => {
  it('accepte une fiche complète', () => {
    expect(sessionInputSchema.safeParse(validInput()).success).toBe(true);
  });

  it('accepte une fiche minimale (listes vides, sans notes)', () => {
    const result = parseSessionInput(validInput({ products: [], waste: [], notes: undefined }));
    expect(result.ok).toBe(true);
  });

  it('accepte toutes les sessions de démo', () => {
    for (const session of generateMockSessions(60)) {
      expect(parseSessionInput(session).ok).toBe(true);
    }
  });

  it('tolère un écart d’une minute sur la durée', () => {
    expect(parseSessionInput(validInput({ durationMin: 91 })).ok).toBe(true);
  });

  it('nettoie les espaces et retire les champs inconnus', () => {
    const result = parseSessionInput(validInput({ waterman: '  Inès ', id: 'pirate', source: 'mcp' }));
    expect(result.ok && result.data).toMatchObject({ waterman: 'Inès' });
    expect(result.ok && 'id' in result.data).toBe(false);
  });

  it('accepte les compteurs aux plafonds', () => {
    expect(parseSessionInput(validInput({ crowd: { ...CROWD_LIMITS } })).ok).toBe(true);
  });
});

describe('sessionInputSchema : horaires et durée', () => {
  it('refuse une fin avant le début', () => {
    expect(issuesOf(validInput({ startTime: '10:00', endTime: '09:00', durationMin: 60 }))).toEqual(['endTime']);
  });

  it('refuse une fin égale au début', () => {
    expect(issuesOf(validInput({ endTime: '08:00' }))).toEqual(['endTime']);
  });

  it('refuse une durée incohérente', () => {
    expect(issuesOf(validInput({ durationMin: 30 }))).toEqual(['durationMin']);
  });

  it.each(['8:00', '24:00', '12:60', 'midi'])('refuse l’heure %s', (startTime) => {
    expect(issuesOf(validInput({ startTime }))).toContain('startTime');
  });

  it.each([0, -5, 1.5, 721])('refuse la durée %s', (durationMin) => {
    expect(issuesOf(validInput({ durationMin }))).toContain('durationMin');
  });

  it.each(['2026-02-30', '03/12/2026', ''])('refuse la date %s', (date) => {
    expect(issuesOf(validInput({ date }))).toContain('date');
  });
});

describe('sessionInputSchema : fréquentation', () => {
  it('refuse 5000 baigneurs', () => {
    const crowd = { ...CROWD_LIMITS, bathers: 5000 };
    expect(issuesOf(validInput({ crowd }))).toEqual(['crowd.bathers']);
  });

  it.each([-1, 2.5, '3', null])('refuse le compteur %s', (value) => {
    const crowd = { ...CROWD_LIMITS, sailBoats: value };
    expect(issuesOf(validInput({ crowd }))).toEqual(['crowd.sailBoats']);
  });

  it('exige tous les compteurs', () => {
    expect(issuesOf(validInput({ crowd: { bathers: 1 } })).length).toBe(4);
  });
});

describe('sessionInputSchema : énumérations', () => {
  it('refuse une pratique inconnue', () => {
    expect(issuesOf(validInput({ practice: 'jetski' }))).toEqual(['practice']);
  });

  it('refuse un produit inconnu', () => {
    expect(issuesOf(validInput({ products: ['huile-de-coco'] }))).toEqual(['products.0']);
  });

  it('refuse un produit en double', () => {
    expect(issuesOf(validInput({ products: ['essence', 'essence'] }))).toEqual(['products']);
  });

  it('refuse un symptôme inconnu ou en double', () => {
    expect(issuesOf(validInput({ symptoms: ['grippe'] }))).toEqual(['symptoms.0']);
    expect(issuesOf(validInput({ symptoms: ['otite', 'otite'] }))).toEqual(['symptoms']);
  });

  it('refuse un déchet inconnu, un compteur nul ou un type répété', () => {
    expect(issuesOf(validInput({ waste: [{ type: 'pneu', count: 1 }] }))).toEqual(['waste.0.type']);
    expect(issuesOf(validInput({ waste: [{ type: 'megots', count: 0 }] }))).toEqual(['waste.0.count']);
    const twice = [
      { type: 'megots', count: 1 },
      { type: 'megots', count: 2 },
    ];
    expect(issuesOf(validInput({ waste: twice }))).toEqual(['waste']);
  });
});

describe('sessionInputSchema : textes', () => {
  it('limite les notes à 500 caractères', () => {
    expect(parseSessionInput(validInput({ notes: 'a'.repeat(MAX_NOTES_LENGTH) })).ok).toBe(true);
    expect(issuesOf(validInput({ notes: 'a'.repeat(MAX_NOTES_LENGTH + 1) }))).toEqual(['notes']);
  });

  it('exige un waterman et un spot non vides', () => {
    expect(issuesOf(validInput({ waterman: '   ', spotId: '' })).sort()).toEqual(['spotId', 'waterman']);
  });

  it('refuse une entrée qui n’est pas un objet', () => {
    expect(parseSessionInput('bonjour').ok).toBe(false);
    expect(parseSessionInput(null).ok).toBe(false);
  });

  it('donne des messages en français', () => {
    const result = parseSessionInput(validInput({ durationMin: 30 }));
    expect(result.ok ? '' : result.issues[0].message).toMatch(/Durée incohérente/);
  });
});
