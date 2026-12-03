import { PRACTICE_LABELS, PRODUCT_LABELS, SYMPTOM_LABELS } from '../labels';
import type { Conditions, SurfSession } from '../types';
import { anonymizeWaterman } from './anonymize';
import { type Anomaly, applyCorrections, detectAnomalies } from './anomalies';
import { simulateAll, type SimulationView, toSimulationView } from './simulate';
import {
  CHEMICAL_WEIGHT,
  computeWaterQuality,
  recencyWeight,
  sessionAgeDays,
  WATER_QUALITY_RULE,
  type WaterQualityResult,
} from './waterQuality';

/**
 * Rapport « Vérifier ce chiffre » : tout ce que le TrustPanel affiche, calculé ici en fonctions pures
 * et sérialisable (passé tel quel d'un composant serveur à un composant client).
 */

export interface TrustSessionRow {
  id: string;
  date: string;
  waterman: string;
  practice: string;
  /** Poids de récence appliqué (1, 0,5 ou 0,25). */
  weight: number;
  wasteCount: number;
  symptoms: string[];
  chemicals: string[];
}

export interface TrustReport {
  spotId: string;
  quality: WaterQualityResult;
  ruleLines: string[];
  rows: TrustSessionRow[];
  computedAt: string;
  lastReportAt: string | null;
  weather: { at: string | null; origin: Conditions['origin'] | null; rainMm24h: number | null };
  /** Anomalies trouvées dans les vraies fiches du spot (déjà exclues du score). */
  anomalies: Anomaly[];
  /** Sans fiches brutes : transmis au composant client. */
  simulations: SimulationView[];
}

export function toTrustRow(session: SurfSession, now: Date): TrustSessionRow {
  return {
    id: session.id,
    date: session.date,
    waterman: anonymizeWaterman(session.waterman),
    practice: PRACTICE_LABELS[session.practice],
    weight: recencyWeight(sessionAgeDays(session, now)),
    wasteCount: session.waste.reduce((sum, w) => sum + w.count, 0),
    symptoms: session.symptoms.map((s) => SYMPTOM_LABELS[s]),
    chemicals: session.products.filter((p) => CHEMICAL_WEIGHT[p] !== undefined).map((p) => PRODUCT_LABELS[p]),
  };
}

export function buildTrustReport(
  spotId: string,
  sessions: SurfSession[],
  conditions: Conditions | null,
  now: Date,
): TrustReport {
  const anomalies = detectAnomalies(sessions, conditions, now);
  const reliable = applyCorrections(sessions, anomalies);
  const quality = computeWaterQuality(reliable, conditions, now);
  const latest = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return {
    spotId,
    quality,
    ruleLines: WATER_QUALITY_RULE.split('\n'),
    rows: quality.usedSessions.map((s) => toTrustRow(s, now)),
    computedAt: now.toISOString(),
    lastReportAt: latest?.createdAt ?? null,
    weather: { at: conditions?.at ?? null, origin: conditions?.origin ?? null, rainMm24h: conditions?.rainMm24h ?? null },
    anomalies,
    simulations: simulateAll(reliable, conditions, now).map(toSimulationView),
  };
}
