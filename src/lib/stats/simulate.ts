import type { AnomalyKind, Conditions, SurfSession } from '../types';
import { applyCorrections, type Anomaly, detectDuplicates, detectInconsistent, detectMissingWeather } from './anomalies';
import { formatDay } from './format';
import { computeWaterQuality, SYMPTOM_SEVERITY, type WaterQualityResult } from './waterQuality';

/**
 * Simulateur d'anomalies (défi BGH Data Detective) : on injecte un cas d'incohérence dans les vraies
 * fiches du spot, puis on compare le score naïf (anomalie non traitée) au score corrigé.
 */

export interface Simulation {
  kind: AnomalyKind;
  title: string;
  /** Ce que l'on injecte dans les données. */
  scenario: string;
  /** Ce que détecte le contrôle et la correction appliquée. */
  anomalies: Anomaly[];
  before: WaterQualityResult;
  after: WaterQualityResult;
  /** Écart en points (après − avant), null si l'un des deux scores est indisponible. */
  delta: number | null;
}

export const SIMULATED_WATERMAN = 'Relevé simulé';

function scoreDelta(before: WaterQualityResult, after: WaterQualityResult): number | null {
  return before.score === null || after.score === null ? null : after.score - before.score;
}

function impact(s: SurfSession): number {
  const waste = s.waste.reduce((sum, w) => sum + w.count, 0);
  return waste + s.symptoms.reduce((sum, sym) => sum + SYMPTOM_SEVERITY[sym], 0);
}

/** Fiche dont la copie pèse le plus : la plus chargée en déchets et symptômes, puis la plus récente. */
export function pickDuplicateTarget(sessions: SurfSession[], now: Date): SurfSession {
  const candidates = computeWaterQuality(sessions, null, now).usedSessions;
  const best = [...candidates].sort((a, b) => impact(b) - impact(a))[0];
  return best ?? syntheticSession(now, { id: 'sim-base', waterman: 'Fiche de démonstration' });
}

export function syntheticSession(now: Date, over: Partial<SurfSession> = {}): SurfSession {
  return {
    id: 'sim-incoherent',
    spotId: '',
    waterman: SIMULATED_WATERMAN,
    practice: 'surf',
    date: now.toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '11:00',
    durationMin: 60,
    crowd: { bathers: 5, practitioners: 10, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
    products: [],
    waste: [{ type: 'plastique', count: 2 }],
    symptoms: [],
    source: 'form',
    createdAt: now.toISOString(),
    ...over,
  };
}

function withOffset(iso: string, minutes: number): string {
  return new Date(Date.parse(iso) + minutes * 60_000).toISOString();
}

export function simulateDuplicate(sessions: SurfSession[], conditions: Conditions | null, now: Date): Simulation {
  const target = pickDuplicateTarget(sessions, now);
  const copies = [1, 2].map((n) => ({ ...target, id: `${target.id}-copie-${n}`, createdAt: withOffset(target.createdAt, n) }));
  const data = [...sessions.filter((s) => s.id !== target.id), target, ...copies];
  const anomalies = detectDuplicates(data);
  return finish({
    kind: 'duplicate',
    title: 'Fiche soumise en double',
    scenario: `La fiche du ${formatDay(target.date)} (${target.startTime}–${target.endTime}) arrive 3 fois, par exemple après un envoi répété sur un réseau instable.`,
    anomalies,
    before: computeWaterQuality(data, conditions, now),
    after: computeWaterQuality(applyCorrections(data, anomalies), conditions, now),
  });
}

export function simulateMissingWeather(sessions: SurfSession[], conditions: Conditions | null, now: Date): Simulation {
  const missing: Conditions | null = conditions ? { ...conditions, rainMm24h: null } : null;
  const measured = conditions?.rainMm24h;
  const real = measured === null || measured === undefined ? '' : ` (valeur réelle : ${measured} mm)`;
  return finish({
    kind: 'missing-weather',
    title: 'Donnée météo manquante',
    scenario: `Le cumul de pluie sur 24 h n'arrive pas${real}. Un calcul naïf le compte comme 0 mm et surestime la qualité de l'eau.`,
    anomalies: detectMissingWeather(missing),
    before: computeWaterQuality(sessions, missing, now, { missingRainAsZero: true }),
    after: computeWaterQuality(sessions, missing, now),
  });
}

export function simulateInconsistent(sessions: SurfSession[], conditions: Conditions | null, now: Date): Simulation {
  const bad = syntheticSession(now, {
    spotId: sessions[0]?.spotId ?? '',
    startTime: '10:00',
    endTime: '09:15',
    durationMin: -45,
    crowd: { bathers: 12, practitioners: 20, fishingBoats: 400, leisureBoats: 3, sailBoats: 1 },
    waste: [{ type: 'plastique', count: 40 }],
  });
  const data = [bad, ...sessions];
  const anomalies = detectInconsistent(data, now);
  return finish({
    kind: 'inconsistent',
    title: 'Relevé incohérent',
    scenario: 'Une fiche arrive avec une durée de −45 min (fin avant le début), 400 bateaux de pêche et 40 déchets plastiques.',
    anomalies,
    before: computeWaterQuality(data, conditions, now),
    after: computeWaterQuality(applyCorrections(data, anomalies), conditions, now),
  });
}

function finish(sim: Omit<Simulation, 'delta'>): Simulation {
  return { ...sim, delta: scoreDelta(sim.before, sim.after) };
}

/** Les trois cas exigés par le défi, rejoués sur les mêmes fiches. */
export function simulateAll(sessions: SurfSession[], conditions: Conditions | null, now: Date): Simulation[] {
  return [
    simulateDuplicate(sessions, conditions, now),
    simulateMissingWeather(sessions, conditions, now),
    simulateInconsistent(sessions, conditions, now),
  ];
}

/** Résultat sans les fiches brutes : seule forme envoyée au navigateur (aucun nom de waterman). */
export type ScoreSummary = Omit<WaterQualityResult, 'usedSessions'> & { usedCount: number };

export interface SimulationView extends Omit<Simulation, 'before' | 'after'> {
  before: ScoreSummary;
  after: ScoreSummary;
}

export function summarize({ usedSessions, ...rest }: WaterQualityResult): ScoreSummary {
  return { ...rest, usedCount: usedSessions.length };
}

export function toSimulationView(sim: Simulation): SimulationView {
  return { ...sim, before: summarize(sim.before), after: summarize(sim.after) };
}

export interface PenaltyComparison {
  label: string;
  before: number;
  after: number;
}

/** Pénalités côte à côte, pour montrer d'où vient l'écart entre les deux scores. */
export function comparePenalties(sim: Pick<Simulation, 'before' | 'after'> | SimulationView): PenaltyComparison[] {
  const labels = new Map([...sim.before.penalties, ...sim.after.penalties].map((p) => [p.key, p.label]));
  const points = (result: Pick<WaterQualityResult, 'penalties'>, key: string) => result.penalties.find((p) => p.key === key)?.points ?? 0;
  return [...labels].map(([key, label]) => ({ label, before: points(sim.before, key), after: points(sim.after, key) }));
}
