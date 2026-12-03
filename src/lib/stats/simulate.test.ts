import { describe, expect, it } from 'vitest';
import { generateMockSessions } from '../mocks/sessions';
import { cleanSession, cleanSessions, dryConditions, NOW } from './fixtures';
import {
  comparePenalties,
  pickDuplicateTarget,
  simulateAll,
  simulateDuplicate,
  simulateInconsistent,
  simulateMissingWeather,
} from './simulate';
import { RAIN_FALLBACK_MM } from './waterQuality';

describe('simulateDuplicate', () => {
  it('copie la fiche la plus lourde et montre que le doublon gonfle les pénalités', () => {
    const heavy = cleanSession({ id: 'heavy', waterman: 'H', waste: [{ type: 'plastique', count: 4 }], symptoms: ['otite'] });
    const sim = simulateDuplicate([...cleanSessions(3), heavy], dryConditions(), NOW);
    expect(sim.kind).toBe('duplicate');
    expect(sim.anomalies[0].excludeIds).toEqual(['heavy-copie-1', 'heavy-copie-2']);
    // Avant : 12 déchets → −12, après : 4 déchets → −4
    expect(sim.before.score).toBeLessThan(sim.after.score ?? 0);
    expect(sim.delta).toBe((sim.after.score ?? 0) - (sim.before.score ?? 0));
    expect(sim.after.usedSessions).toHaveLength(4);
  });

  it("montre qu'un doublon peut fabriquer un score sur des données insuffisantes", () => {
    const sim = simulateDuplicate(cleanSessions(1), dryConditions(), NOW);
    expect(sim.before.score).toBe(100);
    expect(sim.after.score).toBeNull();
    expect(sim.delta).toBeNull();
  });

  it('crée une fiche de démonstration quand le spot est vide', () => {
    expect(pickDuplicateTarget([], NOW).id).toBe('sim-base');
    expect(simulateDuplicate([], null, NOW).anomalies).toHaveLength(1);
  });
});

describe('simulateMissingWeather', () => {
  it('compare 0 mm naïf et le repli prudent', () => {
    const sim = simulateMissingWeather(cleanSessions(3), dryConditions({ rainMm24h: 8 }), NOW);
    expect(sim.before.score).toBe(100);
    expect(sim.after.score).toBe(100 - RAIN_FALLBACK_MM);
    expect(sim.delta).toBe(-RAIN_FALLBACK_MM);
    expect(sim.after.rainMode).toBe('fallback');
    expect(sim.scenario).toContain('8 mm');
    expect(sim.anomalies[0].kind).toBe('missing-weather');
  });

  it('fonctionne sans aucune condition météo', () => {
    const sim = simulateMissingWeather(cleanSessions(3), null, NOW);
    expect(sim.before.rainMode).toBe('missing-as-zero');
    expect(sim.scenario).not.toContain('valeur réelle');
  });
});

describe('simulateInconsistent', () => {
  it("détecte et exclut le relevé à 400 bateaux et durée négative", () => {
    const sim = simulateInconsistent(cleanSessions(3), dryConditions(), NOW);
    expect(sim.anomalies[0].excludeIds).toEqual(['sim-incoherent']);
    expect(sim.anomalies[0].message).toContain('400 bateaux');
    expect(sim.after.score).toBe(100);
    expect(sim.delta).toBeGreaterThan(20);
  });

  it('reste calculable sans fiche', () => {
    expect(simulateInconsistent([], null, NOW).after.score).toBeNull();
  });
});

describe('simulateAll', () => {
  it('rejoue les trois cas exigés sur les données de démo', () => {
    const sims = simulateAll(generateMockSessions(), dryConditions(), NOW);
    expect(sims.map((s) => s.kind)).toEqual(['duplicate', 'missing-weather', 'inconsistent']);
    expect(sims.every((s) => s.anomalies.length > 0)).toBe(true);
  });
});

describe('comparePenalties', () => {
  it("aligne les pénalités avant et après pour expliquer l'écart", () => {
    const rows = comparePenalties(simulateMissingWeather(cleanSessions(3), dryConditions(), NOW));
    expect(rows.find((r) => r.before !== r.after)).toEqual({ label: 'Pluie 24 h (valeur de repli)', before: 0, after: RAIN_FALLBACK_MM });
  });

  it('compte 0 quand un score est indisponible', () => {
    const rows = comparePenalties(simulateDuplicate(cleanSessions(1), dryConditions(), NOW));
    expect(rows.every((r) => r.after === 0)).toBe(true);
    expect(rows).toHaveLength(5);
  });
});
