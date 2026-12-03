import type { Practice, SurfSession, Symptom, WasteObservation, WasteType } from '../types';

export const RECENT_ALERT_DAYS = 14;
const MS_PER_DAY = 86_400_000;
const HAZARDOUS_WASTE = new Set<WasteType>(['dechet-sanitaire', 'hydrocarbures']);

const FRENCH_DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export interface RecentReportItem {
  id: string;
  date: string;
  createdAt: string;
  waterman: string;
  practice: Practice;
  waste: WasteObservation[];
  symptoms: Symptom[];
  notes?: string;
  isRecent: boolean;
}

export interface SpotAlertSummary {
  recentWindowDays: number;
  recentSessionsCount: number;
  recentSymptomsCount: number;
  recentWasteCount: number;
  hazardousWasteCount: number;
  hasAlert: boolean;
  alertHeadline: string | null;
  recentReports: RecentReportItem[];
}

/** Formate une date YYYY-MM-DD ou ISO en date courte française (« 3 déc. 2026 »). */
export function formatFrenchDate(raw: string): string {
  const iso = raw.length === 10 ? `${raw}T12:00:00.000Z` : raw;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return raw;
  return FRENCH_DATE_FORMATTER.format(new Date(ms));
}

function isWithinRecentWindow(session: SurfSession, cutoffMs: number): boolean {
  const ms = Date.parse(session.createdAt);
  if (Number.isFinite(ms)) return ms >= cutoffMs;
  const dateMs = Date.parse(`${session.date}T12:00:00.000Z`);
  return Number.isFinite(dateMs) && dateMs >= cutoffMs;
}

function buildAlertHeadline(symptomsCount: number, hazardousCount: number): string | null {
  if (symptomsCount > 0 && hazardousCount > 0) {
    return `${symptomsCount} symptôme(s) et ${hazardousCount} pollution(s) sensible(s) signalés récemment`;
  }
  if (symptomsCount > 0) {
    const plural = symptomsCount > 1 ? 's' : '';
    return `${symptomsCount} symptôme${plural} signalé${plural} sur les ${RECENT_ALERT_DAYS} derniers jours`;
  }
  if (hazardousCount > 0) {
    const plural = hazardousCount > 1 ? 's' : '';
    return `${hazardousCount} déchet${plural} sanitaire${plural} ou hydrocarbure${plural} signalé${plural}`;
  }
  return null;
}

function hasObservation(session: SurfSession): boolean {
  return session.waste.length > 0 || session.symptoms.length > 0 || Boolean(session.notes?.trim());
}

/**
 * Agrège les derniers signalements (déchets, symptômes, notes) d'un spot
 * à partir des fiches de sessions Surfrider.
 */
export function summarizeSpotReports(
  sessions: readonly SurfSession[],
  now = new Date(),
  maxReports = 5,
): SpotAlertSummary {
  const sorted = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const cutoffMs = now.getTime() - RECENT_ALERT_DAYS * MS_PER_DAY;

  let recentSessionsCount = 0;
  let recentSymptomsCount = 0;
  let recentWasteCount = 0;
  let hazardousWasteCount = 0;

  for (const session of sorted) {
    if (!isWithinRecentWindow(session, cutoffMs)) continue;
    recentSessionsCount++;
    recentSymptomsCount += session.symptoms.length;
    for (const obs of session.waste) {
      recentWasteCount += obs.count;
      if (HAZARDOUS_WASTE.has(obs.type)) {
        hazardousWasteCount += obs.count;
      }
    }
  }

  const recentReports: RecentReportItem[] = sorted
    .filter(hasObservation)
    .slice(0, maxReports)
    .map((session) => ({
      id: session.id,
      date: session.date,
      createdAt: session.createdAt,
      waterman: session.waterman,
      practice: session.practice,
      waste: session.waste,
      symptoms: session.symptoms,
      notes: session.notes,
      isRecent: isWithinRecentWindow(session, cutoffMs),
    }));

  const alertHeadline = buildAlertHeadline(recentSymptomsCount, hazardousWasteCount);

  return {
    recentWindowDays: RECENT_ALERT_DAYS,
    recentSessionsCount,
    recentSymptomsCount,
    recentWasteCount,
    hazardousWasteCount,
    hasAlert: alertHeadline !== null,
    alertHeadline,
    recentReports,
  };
}
