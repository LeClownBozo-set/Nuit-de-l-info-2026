import { describe, expect, it } from 'vitest';
import { makeDecision } from '../data/test-utils';
import { ANOMALY_LABELS, CHOICE_LABELS, latestDecisionFor, parseDecision, summarizeDecision } from './decision';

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
    expect(parseDecision({ ...valid, spotId: ' ' })).toEqual({ ok: false, error: 'Spot manquant ou invalide.' });
    expect(parseDecision({ ...valid, spotId: '<script>' }).ok).toBe(false);
    expect(parseDecision({ ...valid, reason: 'x'.repeat(301) }).ok).toBe(false);
  });

  it("borne le nombre et la forme des identifiants de fiches (action serveur publique)", () => {
    const ids = (n: number) => Array.from({ length: n }, (_, i) => `s-${i}`).join(',');
    expect(parseDecision({ ...valid, sessionIds: ids(10) }).ok).toBe(true);
    expect(parseDecision({ ...valid, sessionIds: ids(11) })).toEqual({ ok: false, error: 'Trop de fiches concernées.' });
    expect(parseDecision({ ...valid, sessionIds: 'x'.repeat(5000) })).toEqual({ ok: false, error: 'Trop de fiches concernées.' });
    expect(parseDecision({ ...valid, sessionIds: 'a;DROP TABLE' })).toEqual({ ok: false, error: 'Identifiant de fiche invalide.' });
  });

  it('traite les champs absents ou non textuels comme vides', () => {
    expect(parseDecision({ ...valid, sessionIds: undefined, reason: 42 })).toMatchObject({ ok: true, input: { sessionIds: [] } });
  });

  it('a un libellé pour chaque cas et chaque choix', () => {
    expect(Object.keys(ANOMALY_LABELS)).toHaveLength(3);
    expect(CHOICE_LABELS['keep-to-verify']).toContain('vérifier');
  });
});

describe('latestDecisionFor', () => {
  const decisions = [
    makeDecision({ id: 'd3', anomaly: 'inconsistent', sessionIds: ['x'] }),
    makeDecision({ id: 'd2', anomaly: 'duplicate', sessionIds: ['b', 'a'] }),
    makeDecision({ id: 'd1', anomaly: 'duplicate', sessionIds: ['a', 'b'] }),
  ];

  it('renvoie la plus récente du même type', () => {
    expect(latestDecisionFor(decisions, 'duplicate')?.id).toBe('d2');
  });

  it('filtre sur les mêmes fiches, dans n’importe quel ordre', () => {
    expect(latestDecisionFor(decisions, 'duplicate', ['a', 'b'])?.id).toBe('d2');
    expect(latestDecisionFor(decisions, 'duplicate', ['a'])).toBeNull();
    expect(latestDecisionFor(decisions, 'missing-weather')).toBeNull();
  });
});

describe('summarizeDecision', () => {
  it('résume choix, date et motif', () => {
    const summary = summarizeDecision(makeDecision({ choice: 'keep-to-verify', reason: 'À recouper' }));
    expect(summary?.choice).toBe('keep-to-verify');
    expect(summary?.text).toMatch(/^Laissée « à vérifier » le .*2026.* : « À recouper »$/);
    expect(summarizeDecision(null)).toBeNull();
  });
});
