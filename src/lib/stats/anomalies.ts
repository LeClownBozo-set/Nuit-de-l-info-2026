import type { AnomalyKind, Conditions, SurfSession } from '../types';
import { formatDay } from './format';
import { RAIN_FALLBACK_MM } from './waterQuality';

/**
 * Détection d'anomalies sur les fiches d'un spot (défi BGH Data Detective).
 * Fonctions pures, réutilisées par le TrustPanel et par le serveur MCP (outil de vérification).
 */

export interface Anomaly {
  kind: AnomalyKind;
  /** Fiches concernées (pour un doublon : la fiche conservée en premier). */
  sessionIds: string[];
  /** Fiches que la correction proposée retire du calcul. */
  excludeIds: string[];
  /** Ce qui a été détecté, en clair. */
  message: string;
  /** Correction proposée, en clair. */
  correction: string;
}

/** Seuils au-delà desquels un relevé est jugé physiquement incohérent. */
export const LIMITS = {
  maxDurationMin: 12 * 60,
  durationToleranceMin: 5,
  maxPeople: 2000,
  maxBoatsPerType: 100,
  maxWastePerType: 500,
} as const;

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase('fr');
}

function overlaps(a: SurfSession, b: SurfSession): boolean {
  return timeToMinutes(a.startTime) < timeToMinutes(b.endTime) && timeToMinutes(b.startTime) < timeToMinutes(a.endTime);
}

/** Même spot, même waterman, même jour et créneaux qui se chevauchent. */
export function isDuplicateOf(a: SurfSession, b: SurfSession): boolean {
  return (
    a.id !== b.id &&
    a.spotId === b.spotId &&
    a.date === b.date &&
    normalizeName(a.waterman) === normalizeName(b.waterman) &&
    overlaps(a, b)
  );
}

/** Regroupe les doublons : la fiche la plus ancienne (createdAt) est conservée. */
export function detectDuplicates(sessions: SurfSession[]): Anomaly[] {
  const byAge = [...sessions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const seen = new Set<string>();
  const anomalies: Anomaly[] = [];
  for (const kept of byAge) {
    if (seen.has(kept.id)) continue;
    const copies = byAge.filter((other) => !seen.has(other.id) && isDuplicateOf(kept, other));
    if (copies.length === 0) continue;
    copies.forEach((c) => seen.add(c.id));
    const excludeIds = copies.map((c) => c.id);
    anomalies.push({
      kind: 'duplicate',
      sessionIds: [kept.id, ...excludeIds],
      excludeIds,
      message: `Fiche soumise ${copies.length + 1} fois (même waterman, même spot, le ${formatDay(kept.date)} entre ${kept.startTime} et ${kept.endTime}).`,
      correction: `Garder la première fiche reçue et retirer ${copies.length === 1 ? 'la copie' : `les ${copies.length} copies`}.`,
    });
  }
  return anomalies;
}

type Check = (s: SurfSession, now: Date) => string | null;

const totalPeople = (s: SurfSession) => s.crowd.bathers + s.crowd.practitioners;
const boatCounts = (s: SurfSession) => [s.crowd.fishingBoats, s.crowd.leisureBoats, s.crowd.sailBoats];
const crowdValues = (s: SurfSession) => [s.crowd.bathers, s.crowd.practitioners, ...boatCounts(s)];

/** Une règle par incohérence possible : renvoie le motif, ou null si le relevé est plausible. */
const CHECKS: Check[] = [
  (s) => (s.durationMin <= 0 ? `durée nulle ou négative (${s.durationMin} min)` : null),
  (s) => (s.durationMin > LIMITS.maxDurationMin ? `durée de plus de 12 h (${s.durationMin} min)` : null),
  (s) => (timeToMinutes(s.endTime) <= timeToMinutes(s.startTime) ? `fin (${s.endTime}) avant le début (${s.startTime})` : null),
  (s) => {
    const span = timeToMinutes(s.endTime) - timeToMinutes(s.startTime);
    return span > 0 && s.durationMin > 0 && Math.abs(span - s.durationMin) > LIMITS.durationToleranceMin
      ? `durée déclarée (${s.durationMin} min) différente du créneau (${span} min)`
      : null;
  },
  (s) => (crowdValues(s).some((n) => n < 0) ? 'fréquentation négative' : null),
  (s) => (totalPeople(s) > LIMITS.maxPeople ? `${totalPeople(s)} personnes à l'eau` : null),
  (s) => {
    const max = Math.max(...boatCounts(s));
    return max > LIMITS.maxBoatsPerType ? `${max} bateaux d'un même type` : null;
  },
  (s) => {
    const bad = s.waste.find((w) => w.count < 0 || w.count > LIMITS.maxWastePerType);
    return bad ? `${bad.count} déchets de type ${bad.type}` : null;
  },
  (s, now) => (s.date > now.toISOString().slice(0, 10) ? `date future (${s.date})` : null),
];

export function inconsistencyReasons(session: SurfSession, now: Date): string[] {
  return CHECKS.map((check) => check(session, now)).filter((r): r is string => r !== null);
}

export function detectInconsistent(sessions: SurfSession[], now: Date): Anomaly[] {
  return sessions.flatMap((s) => {
    const reasons = inconsistencyReasons(s, now);
    if (reasons.length === 0) return [];
    return [
      {
        kind: 'inconsistent' as const,
        sessionIds: [s.id],
        excludeIds: [s.id],
        message: `Relevé incohérent du ${formatDay(s.date)} : ${reasons.join(', ')}.`,
        correction: 'Exclure cette fiche du calcul.',
      },
    ];
  });
}

export function detectMissingWeather(conditions: Conditions | null): Anomaly[] {
  if (conditions && conditions.rainMm24h !== null) return [];
  return [
    {
      kind: 'missing-weather',
      sessionIds: [],
      excludeIds: [],
      message: conditions ? 'Cumul de pluie sur 24 h absent des conditions météo.' : 'Aucune condition météo disponible pour ce spot.',
      correction: `Appliquer la valeur de repli prudente de ${RAIN_FALLBACK_MM} mm plutôt que 0 mm.`,
    },
  ];
}

/** Toutes les anomalies d'un jeu de fiches, dans l'ordre : doublons, météo, incohérences. */
export function detectAnomalies(sessions: SurfSession[], conditions: Conditions | null, now: Date): Anomaly[] {
  return [...detectDuplicates(sessions), ...detectMissingWeather(conditions), ...detectInconsistent(sessions, now)];
}

/** Applique les corrections proposées : retire les copies et les relevés incohérents. */
export function applyCorrections(sessions: SurfSession[], anomalies: Anomaly[]): SurfSession[] {
  const excluded = new Set(anomalies.flatMap((a) => a.excludeIds));
  return sessions.filter((s) => !excluded.has(s.id));
}
