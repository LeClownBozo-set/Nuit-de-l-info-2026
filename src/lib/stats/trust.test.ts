import { describe, expect, it } from 'vitest';
import { cleanSession, cleanSessions, dryConditions, NOW } from './fixtures';
import { buildTrustReport, toTrustRow } from './trust';

describe('toTrustRow', () => {
  it('anonymise le waterman et ne garde que ce qui compte dans le score', () => {
    const row = toTrustRow(
      cleanSession({
        waterman: 'Maïa',
        date: '2026-11-25',
        products: ['essence', 'maquillage'],
        waste: [
          { type: 'plastique', count: 2 },
          { type: 'megots', count: 3 },
        ],
        symptoms: ['otite'],
      }),
      NOW,
    );
    expect(row.waterman).not.toContain('Maïa');
    expect(row).toMatchObject({ practice: 'Surf', weight: 0.5, wasteCount: 5, symptoms: ['Otite'], chemicals: ['Essence'] });
  });
});

describe('buildTrustReport', () => {
  it('expose score, règle, fiches utilisées, météo, anomalies réelles et simulations', () => {
    const fresh = cleanSessions(3);
    const dup = { ...fresh[0], id: 'dup', createdAt: '2026-12-03T23:00:00.000Z' };
    const report = buildTrustReport('spot', [...fresh, dup], dryConditions({ rainMm24h: 3 }), NOW);
    expect(report.quality.score).toBe(97);
    expect(report.rows.map((r) => r.id)).toEqual(['c-3', 'c-2', 'c-1']);
    expect(report.ruleLines.length).toBeGreaterThan(5);
    expect(report.lastReportAt).toBe('2026-12-03T23:00:00.000Z');
    expect(report.weather).toEqual({ at: NOW.toISOString(), origin: 'mock', rainMm24h: 3 });
    expect(report.anomalies.map((a) => a.kind)).toEqual(['duplicate']);
    expect(report.simulations).toHaveLength(3);
    expect(report.computedAt).toBe(NOW.toISOString());
  });

  it('reste affichable sans fiche ni météo', () => {
    const report = buildTrustReport('spot', [], null, NOW);
    expect(report.quality.score).toBeNull();
    expect(report.lastReportAt).toBeNull();
    expect(report.weather).toEqual({ at: null, origin: null, rainMm24h: null });
    expect(report.anomalies.map((a) => a.kind)).toEqual(['missing-weather']);
  });

  it('est sérialisable et ne transmet aucun nom de waterman au client', () => {
    const named = cleanSessions(3).map((s, i) => ({ ...s, waterman: `Maïa${i}` }));
    const report = buildTrustReport('spot', named, dryConditions(), NOW);
    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
    const clientPayload = JSON.stringify(report.simulations);
    expect(clientPayload).not.toContain('Maïa');
    expect(report.simulations[0].after.usedCount).toBe(3);
  });
});
