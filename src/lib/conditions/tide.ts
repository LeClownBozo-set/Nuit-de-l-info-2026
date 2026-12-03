import type { Tide } from '../types';
import type { TideStatus } from './types';

interface TidePoint {
  ms: number;
  level: number;
}

const FRENCH_TIME_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Paris',
});

/** Formate un horodatage ISO en heure locale française (« 14h30 »). */
export function formatFrenchHour(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '--h--';
  const parts = FRENCH_TIME_FORMATTER.formatToParts(new Date(ms));
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '--';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '--';
  return `${hour}h${minute}`;
}

/** Normalise une date Open-Meteo (souvent sans suffixe Z) en millisecondes UTC. */
export function parseOpenMeteoTime(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const hasZone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed);
  const normalized = hasZone ? trimmed : `${trimmed}Z`;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

function toValidPoints(times: readonly string[], seaLevels: readonly (number | null)[]): TidePoint[] {
  const len = Math.min(times.length, seaLevels.length);
  const points: TidePoint[] = [];
  for (let i = 0; i < len; i++) {
    const level = seaLevels[i];
    if (level === null || !Number.isFinite(level)) continue;
    const ms = parseOpenMeteoTime(times[i]);
    if (ms === null) continue;
    points.push({ ms, level });
  }
  return points.sort((a, b) => a.ms - b.ms);
}

function findPlateauEnd(points: readonly TidePoint[], start: number): number {
  let end = start + 1;
  while (end < points.length && points[end].level === points[start].level) {
    end++;
  }
  return end;
}

function interpolateExtremumMs(prev: TidePoint, curr: TidePoint, next: TidePoint): number {
  const denom = prev.level - 2 * curr.level + next.level;
  if (denom === 0) return curr.ms;
  const rawOffset = (0.5 * (prev.level - next.level)) / denom;
  const offset = Math.max(-0.5, Math.min(0.5, rawOffset));
  const stepMs = offset >= 0 ? next.ms - curr.ms : curr.ms - prev.ms;
  return Math.round(curr.ms + offset * stepMs);
}

function classifyPlateau(
  points: readonly TidePoint[],
  start: number,
  end: number,
): { kind: 'high' | 'low'; ms: number } | null {
  const before = points[start - 1];
  const curr = points[start];
  const after = points[end];
  const isHigh = curr.level > before.level && curr.level > after.level;
  const isLow = curr.level < before.level && curr.level < after.level;
  if (!isHigh && !isLow) return null;

  const ms =
    end === start + 1
      ? interpolateExtremumMs(before, curr, after)
      : Math.round((curr.ms + points[end - 1].ms) / 2);

  return { kind: isHigh ? 'high' : 'low', ms };
}

interface TideExtremum {
  kind: 'high' | 'low';
  ms: number;
}

function extractExtrema(points: readonly TidePoint[]): TideExtremum[] {
  const extrema: TideExtremum[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    if (points[i].level === points[i - 1].level) continue;
    const end = findPlateauEnd(points, i);
    if (end >= points.length) break;
    const extremum = classifyPlateau(points, i, end);
    if (extremum) extrema.push(extremum);
  }
  return extrema;
}

/**
 * Calcule la prochaine pleine mer et la prochaine basse mer à partir
 * de la série horaire `sea_level_height_msl` d'Open-Meteo Marine.
 */
export function computeNextTide(
  times: readonly string[],
  seaLevels: readonly (number | null)[] | undefined,
  now = new Date(),
): Tide | undefined {
  if (!seaLevels || seaLevels.length < 3) return undefined;
  const points = toValidPoints(times, seaLevels);
  if (points.length < 3) return undefined;

  const nowMs = now.getTime();
  const future = extractExtrema(points).filter((e) => e.ms > nowMs);
  const nextHigh = future.find((e) => e.kind === 'high');
  const nextLow = future.find((e) => e.kind === 'low');

  if (!nextHigh || !nextLow) return undefined;
  return {
    nextHigh: new Date(nextHigh.ms).toISOString(),
    nextLow: new Date(nextLow.ms).toISOString(),
  };
}

/** Déduit la tendance actuelle (montante / descendante) et le prochain extrême de marée. */
export function getTideStatus(tide: Tide | undefined, now = new Date()): TideStatus {
  if (!tide) {
    return { trend: 'unknown', label: 'Marée indisponible', nextEventLabel: null, nextEventAt: null };
  }

  const highMs = Date.parse(tide.nextHigh);
  const lowMs = Date.parse(tide.nextLow);
  if (!Number.isFinite(highMs) || !Number.isFinite(lowMs)) {
    return { trend: 'unknown', label: 'Marée indisponible', nextEventLabel: null, nextEventAt: null };
  }

  const nowMs = now.getTime();
  const highFuture = highMs >= nowMs;
  const lowFuture = lowMs >= nowMs;
  const rising = (highFuture && (!lowFuture || highMs <= lowMs)) || (!highFuture && !lowFuture && highMs >= lowMs);

  if (rising) {
    return {
      trend: 'rising',
      label: 'Marée montante',
      nextEventLabel: `Pleine mer à ${formatFrenchHour(tide.nextHigh)}`,
      nextEventAt: tide.nextHigh,
    };
  }

  return {
    trend: 'falling',
    label: 'Marée descendante',
    nextEventLabel: `Basse mer à ${formatFrenchHour(tide.nextLow)}`,
    nextEventAt: tide.nextLow,
  };
}
