import { PRODUCT_LABELS, SYMPTOM_LABELS, WASTE_LABELS } from '../labels';
import { formatMonth } from './format';
import { SYMPTOMS, type CountItem, type Product, type SurfSession, type Symptom, type WasteType } from '../types';
import { countBy } from './index';

/**
 * Agrégats du tableau de bord Surfrider (enjeu 3 du sujet national). Fonctions pures.
 * Chaque graphe a un titre qui énonce la conclusion : les phrases sont calculées ici.
 */

/** Saison officielle de surveillance des eaux de baignade en France : 15 juin → 15 septembre. */
export const SUMMER_SEASON = { start: '06-15', end: '09-15' } as const;

export function isSummerSeason(day: string): boolean {
  const monthDay = day.slice(5, 10);
  return monthDay >= SUMMER_SEASON.start && monthDay <= SUMMER_SEASON.end;
}

export type SymptomMonth = { month: string; sessions: number } & Record<Symptom, number>;

export interface DashboardStats {
  sessionsCount: number;
  watermenCount: number;
  exposureHours: number;
  offSeasonCount: number;
  /** 0-1 */
  offSeasonShare: number;
  sessionsWithSymptoms: number;
  symptomsByMonth: SymptomMonth[];
  topProducts: CountItem<Product>[];
  /** Total des déchets comptés, par type. */
  topWaste: CountItem<WasteType>[];
}

function emptyMonth(month: string): SymptomMonth {
  return { month, sessions: 0, otite: 0, gastro: 0, irritation: 0, autre: 0 };
}

export function symptomsByMonth(sessions: SurfSession[]): SymptomMonth[] {
  const months = new Map<string, SymptomMonth>();
  for (const s of sessions) {
    const key = s.date.slice(0, 7);
    const month = months.get(key) ?? emptyMonth(key);
    month.sessions += 1;
    for (const symptom of s.symptoms) month[symptom] += 1;
    months.set(key, month);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function wasteTotals(sessions: SurfSession[]): CountItem<WasteType>[] {
  const totals = new Map<WasteType, number>();
  for (const w of sessions.flatMap((s) => s.waste)) totals.set(w.type, (totals.get(w.type) ?? 0) + w.count);
  return [...totals].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}

export function computeDashboard(sessions: SurfSession[]): DashboardStats {
  const offSeasonCount = sessions.filter((s) => !isSummerSeason(s.date)).length;
  const minutes = sessions.reduce((sum, s) => sum + Math.max(0, s.durationMin), 0);
  return {
    sessionsCount: sessions.length,
    watermenCount: new Set(sessions.map((s) => s.waterman.trim().toLocaleLowerCase('fr'))).size,
    exposureHours: Math.round(minutes / 6) / 10,
    offSeasonCount,
    offSeasonShare: sessions.length ? offSeasonCount / sessions.length : 0,
    sessionsWithSymptoms: sessions.filter((s) => s.symptoms.length > 0).length,
    symptomsByMonth: symptomsByMonth(sessions),
    topProducts: countBy(sessions.flatMap((s) => s.products)).slice(0, 6),
    topWaste: wasteTotals(sessions).slice(0, 6),
  };
}

const percent = (share: number) => `${Math.round(share * 100)} %`;
const agree = (n: number, word: string) => (n > 1 ? `${word}s` : word);
const plural = (n: number, word: string) => `${n.toLocaleString('fr-FR')} ${agree(n, word)}`;

function symptomHeadline(stats: DashboardStats): string {
  const months = stats.symptomsByMonth.filter((m) => SYMPTOMS.some((s) => m[s] > 0)).length;
  if (months === 0) return 'Aucun symptôme signalé sur la période';
  const touched = stats.sessionsWithSymptoms;
  return `Des symptômes signalés ${months} mois sur ${stats.symptomsByMonth.length}, ${plural(touched, 'session')} ${agree(touched, 'touchée')}`;
}

/** Titres-conclusions des graphes et indicateurs. */
export function headlines(stats: DashboardStats) {
  const topProduct = stats.topProducts[0];
  const topWaste = stats.topWaste[0];
  const wasteTotal = stats.topWaste.reduce((sum, w) => sum + w.count, 0);
  return {
    exposure: `${stats.exposureHours.toLocaleString('fr-FR')} h passées dans l'eau, par ${plural(stats.watermenCount, 'pratiquant')}`,
    offSeason: `${percent(stats.offSeasonShare)} des sessions ont lieu hors de la saison de surveillance officielle (15 juin – 15 septembre)`,
    symptoms: symptomHeadline(stats),
    products: topProduct
      ? `${PRODUCT_LABELS[topProduct.key]} : le produit le plus déclaré (${percent(topProduct.count / stats.sessionsCount)} des sessions)`
      : 'Aucun produit déclaré sur la période',
    waste: topWaste
      ? `${WASTE_LABELS[topWaste.key]} : ${percent(topWaste.count / wasteTotal)} des ${wasteTotal.toLocaleString('fr-FR')} déchets signalés`
      : 'Aucun déchet signalé sur la période',
  };
}

/** Données prêtes pour les graphes (libellés français, aucun nom de waterman). */
export function chartData(stats: DashboardStats) {
  return {
    symptomSeries: SYMPTOMS.map((key, i) => ({ key, label: SYMPTOM_LABELS[key], color: `var(--chart-${i + 1})` })),
    symptomMonths: stats.symptomsByMonth.map((m) => ({ ...m, label: formatMonth(m.month) })),
    products: stats.topProducts.map((p) => ({ label: PRODUCT_LABELS[p.key], value: p.count })),
    waste: stats.topWaste.map((w) => ({ label: WASTE_LABELS[w.key], value: w.count })),
  };
}
