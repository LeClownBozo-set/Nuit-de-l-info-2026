import { describe, expect, it } from 'vitest';
import { chartData, computeDashboard, headlines, isSummerSeason, symptomsByMonth, wasteTotals } from './dashboard';
import { cleanSession } from './fixtures';

const sessions = [
  cleanSession({ id: '1', waterman: 'Maïa', date: '2026-07-14', durationMin: 90, symptoms: ['otite'], products: ['creme-solaire'], waste: [{ type: 'plastique', count: 3 }] }),
  cleanSession({ id: '2', waterman: 'maïa ', date: '2026-11-02', durationMin: 60, products: ['creme-solaire', 'essence'], waste: [{ type: 'megots', count: 1 }, { type: 'plastique', count: 2 }] }),
  cleanSession({ id: '3', waterman: 'Tom', date: '2026-11-20', durationMin: 30, symptoms: ['gastro', 'irritation'] }),
  cleanSession({ id: '4', waterman: 'Lina', date: '2026-12-01', durationMin: -15 }),
];

describe('isSummerSeason', () => {
  it('borne la saison du 15 juin au 15 septembre inclus', () => {
    expect(isSummerSeason('2026-06-14')).toBe(false);
    expect(isSummerSeason('2026-06-15')).toBe(true);
    expect(isSummerSeason('2026-09-15')).toBe(true);
    expect(isSummerSeason('2026-09-16')).toBe(false);
  });
});

describe('computeDashboard', () => {
  const stats = computeDashboard(sessions);

  it("calcule sessions, pratiquants distincts et heures d'exposition (durées négatives ignorées)", () => {
    expect(stats.sessionsCount).toBe(4);
    expect(stats.watermenCount).toBe(3);
    expect(stats.exposureHours).toBe(3);
  });

  it('mesure la part hors saison', () => {
    expect(stats.offSeasonCount).toBe(3);
    expect(stats.offSeasonShare).toBe(0.75);
  });

  it('range les symptômes par mois', () => {
    expect(symptomsByMonth(sessions)).toEqual([
      { month: '2026-07', sessions: 1, otite: 1, gastro: 0, irritation: 0, autre: 0 },
      { month: '2026-11', sessions: 2, otite: 0, gastro: 1, irritation: 1, autre: 0 },
      { month: '2026-12', sessions: 1, otite: 0, gastro: 0, irritation: 0, autre: 0 },
    ]);
    expect(stats.sessionsWithSymptoms).toBe(2);
  });

  it('additionne les déchets par type et compte les produits', () => {
    expect(wasteTotals(sessions)).toEqual([
      { key: 'plastique', count: 5 },
      { key: 'megots', count: 1 },
    ]);
    expect(stats.topProducts[0]).toEqual({ key: 'creme-solaire', count: 2 });
  });

  it('gère une sélection vide', () => {
    expect(computeDashboard([])).toMatchObject({ sessionsCount: 0, offSeasonShare: 0, exposureHours: 0 });
  });
});

describe('headlines', () => {
  it('énonce la conclusion de chaque graphe', () => {
    const h = headlines(computeDashboard(sessions));
    expect(h.exposure).toBe("3 h passées dans l'eau, par 3 pratiquants");
    expect(h.offSeason).toContain('75 %');
    expect(h.symptoms).toBe('Des symptômes signalés 2 mois sur 3, 2 sessions touchées');
    expect(h.products).toBe('Crème solaire : le produit le plus déclaré (50 % des sessions)');
    expect(h.waste).toBe('Plastique : 83 % des 6 déchets signalés');
  });

  it('a des phrases pour une période sans données', () => {
    const h = headlines(computeDashboard([]));
    expect(h.symptoms).toContain('Aucun symptôme');
    expect(h.products).toContain('Aucun produit');
    expect(h.waste).toContain('Aucun déchet');
    expect(h.exposure).toContain('0 pratiquant');
  });

  it('accorde au singulier', () => {
    const h = headlines(computeDashboard([sessions[0]]));
    expect(h.symptoms).toBe('Des symptômes signalés 1 mois sur 1, 1 session touchée');
  });
});

describe('chartData', () => {
  it('prépare libellés français et séries dans un ordre fixe', () => {
    const data = chartData(computeDashboard(sessions));
    expect(data.symptomSeries.map((s) => s.color)).toEqual(['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']);
    expect(data.symptomSeries[1].label).toBe('Gastro-entérite');
    expect(data.symptomMonths[0].label).toMatch(/juil\.? 2026/);
    expect(data.products[0]).toEqual({ label: 'Crème solaire', value: 2 });
    expect(data.waste[0]).toEqual({ label: 'Plastique', value: 5 });
  });
});
