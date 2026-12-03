import type { Spot, SurfSession } from '../types';
import { formatLocalDate } from './session';

export interface SpotFrequency {
  spotId: string;
  name: string;
  city: string;
  sessionsCount: number;
  totalDurationMin: number;
}

export interface ExposureSummary {
  sessionsCount: number;
  totalDurationMin: number;
  monthlySessionsCount: number;
  monthlyDurationMin: number;
  offSeasonSessionsCount: number;
  topSpots: SpotFrequency[];
  lastSessionDate: string | null;
}

/**
 * Formate une durée en minutes en français lisible (« 45 min », « 1 h », « 1 h 30 »).
 */
export function formatDuration(totalMin: number): string {
  if (!Number.isFinite(totalMin) || totalMin <= 0) return '0 min';
  const rounded = Math.round(totalMin);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${String(minutes).padStart(2, '0')}`;
}

export function getMonthKey(reference: Date | string): string {
  if (typeof reference === 'string') {
    return reference.slice(0, 7);
  }
  return formatLocalDate(reference).slice(0, 7);
}

export function isSameMonth(dateYmd: string, reference: Date | string): boolean {
  const key = getMonthKey(reference);
  return /^\d{4}-\d{2}$/.test(key) && dateYmd.startsWith(key);
}

/** Hors saison de surveillance européenne (octobre à mai). */
export function isOffSeasonSessionDate(dateYmd: string): boolean {
  const match = /^\d{4}-(\d{2})-\d{2}$/.exec(dateYmd);
  if (!match) return false;
  const month = Number(match[1]);
  return month < 6 || month > 9;
}

export function computeTotalExposureMin(sessions: readonly SurfSession[]): number {
  let total = 0;
  for (const session of sessions) {
    if (Number.isFinite(session.durationMin) && session.durationMin > 0) {
      total += session.durationMin;
    }
  }
  return total;
}

export function filterSessionsByMonth(
  sessions: readonly SurfSession[],
  reference: Date | string = new Date(),
): SurfSession[] {
  return sessions.filter((session) => isSameMonth(session.date, reference));
}

export function computeMonthlyExposureMin(
  sessions: readonly SurfSession[],
  reference: Date | string = new Date(),
): number {
  return computeTotalExposureMin(filterSessionsByMonth(sessions, reference));
}

function compareSpotFrequency(a: SpotFrequency, b: SpotFrequency): number {
  if (b.sessionsCount !== a.sessionsCount) return b.sessionsCount - a.sessionsCount;
  if (b.totalDurationMin !== a.totalDurationMin) return b.totalDurationMin - a.totalDurationMin;
  return a.name.localeCompare(b.name, 'fr');
}

export function computeTopSpots(
  sessions: readonly SurfSession[],
  spots: readonly Spot[],
  limit = 5,
): SpotFrequency[] {
  const spotMap = new Map(spots.map((spot) => [spot.id, spot]));
  const counts = new Map<string, SpotFrequency>();

  for (const session of sessions) {
    const existing = counts.get(session.spotId);
    if (existing) {
      existing.sessionsCount += 1;
      existing.totalDurationMin += Math.max(0, session.durationMin);
      continue;
    }
    const spot = spotMap.get(session.spotId);
    counts.set(session.spotId, {
      spotId: session.spotId,
      name: spot?.name ?? session.spotId,
      city: spot?.city ?? '',
      sessionsCount: 1,
      totalDurationMin: Math.max(0, session.durationMin),
    });
  }

  return [...counts.values()].sort(compareSpotFrequency).slice(0, Math.max(0, limit));
}

function findLatestSessionDate(sessions: readonly SurfSession[]): string | null {
  let latest: string | null = null;
  for (const session of sessions) {
    if (latest === null || session.date > latest) {
      latest = session.date;
    }
  }
  return latest;
}

export function computeExposureSummary(
  sessions: readonly SurfSession[],
  spots: readonly Spot[],
  reference: Date | string = new Date(),
): ExposureSummary {
  const monthly = filterSessionsByMonth(sessions, reference);
  const offSeasonSessionsCount = sessions.filter((s) => isOffSeasonSessionDate(s.date)).length;

  return {
    sessionsCount: sessions.length,
    totalDurationMin: computeTotalExposureMin(sessions),
    monthlySessionsCount: monthly.length,
    monthlyDurationMin: computeTotalExposureMin(monthly),
    offSeasonSessionsCount,
    topSpots: computeTopSpots(sessions, spots),
    lastSessionDate: findLatestSessionDate(sessions),
  };
}
