import { describe, expect, it } from 'vitest';
import { ANOMALY_LABELS, CHOICE_LABELS, parseDecision } from './decision';

const valid = { spotId: 'hossegor-la-graviere', anomaly: 'duplicate', sessionIds: 'a, b,,c', choice: 'accept', reason: '' };

describe('parseDecision', () => {
  it('accepte une correction sans motif et ajoute un motif par défaut', () => {
    const result = parseDecision(valid);
    expect(result).toEqual({
      ok: true,
      input: { spotId: 'hossegor-la-graviere', anomaly: 'duplicate', sessionIds: ['a', 'b', 'c'], choice: 'accept', reason: 'Correction proposée jugée juste.' },
    });
  });

  it('exige un motif pour laisser à vérifier', () => {
    const result = parseDecision({ ...valid, choice: 'keep-to-verify', reason: ' ok ' });
    expect(result).toEqual({ ok: false, error: expect.stringContaining('motif') });
    const okResult = parseDecision({ ...valid, choice: 'keep-to-verify', reason: '  Le surfeur a pu faire deux sessions  ' });
    expect(okResult.ok && okResult.input.reason).toBe('Le surfeur a pu faire deux sessions');
  });

  it('refuse un type ou un choix inconnu, un spot vide ou un motif trop long', () => {
    expect(parseDecision({ ...valid, anomaly: 'virus' })).toEqual({ ok: false, error: "Type d'anomalie inconnu." });
    expect(parseDecision({ ...valid, choice: 'peut-être' })).toEqual({ ok: false, error: 'Choisissez une option.' });
    expect(parseDecision({ ...valid, spotId: ' ' })).toEqual({ ok: false, error: 'Spot manquant.' });
    expect(parseDecision({ ...valid, reason: 'x'.repeat(301) }).ok).toBe(false);
  });

  it('traite les champs absents ou non textuels comme vides', () => {
    expect(parseDecision({ ...valid, sessionIds: undefined, reason: 42 })).toMatchObject({ ok: true, input: { sessionIds: [] } });
  });

  it('a un libellé pour chaque cas et chaque choix', () => {
    expect(Object.keys(ANOMALY_LABELS)).toHaveLength(3);
    expect(CHOICE_LABELS['keep-to-verify']).toContain('vérifier');
  });
});
