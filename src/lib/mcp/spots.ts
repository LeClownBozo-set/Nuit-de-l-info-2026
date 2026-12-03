import { haversineKm } from '../conditions/cluster';
import { summarizeSpotReports } from '../conditions/reports';
import { classifyWaterQuality, computeSurfScore } from '../conditions/scoring';
import { computeSpotStats } from '../stats';
import type {
  Conditions,
  Practice,
  Product,
  Spot,
  SurfSession,
  SurfSessionInput,
  Symptom,
  WasteObservation,
} from '../types';
import {
  buildQuickTimeRange,
  computeDurationMin,
  computeTimeRangeFromEnd,
  formatLocalDate,
  parseSessionInput,
} from '../validation/session';

export type SpotResolution =
  | { status: 'found'; spot: Spot }
  | { status: 'ambiguous'; candidates: Spot[] }
  | { status: 'not_found' };

export type SurfLevel = 'debutant' | 'intermediaire' | 'confirme';

export interface LogSessionCandidateInput {
  spot: string;
  waterman?: string;
  practice?: Practice;
  date?: string;
  startTime?: string;
  endTime?: string;
  durationMin?: number;
  crowd?: Partial<SurfSessionInput['crowd']>;
  products?: Product[];
  waste?: WasteObservation[];
  symptoms?: Symptom[];
  notes?: string;
}

export type SessionBuildResult =
  | { ok: true; spot: Spot; sessionInput: SurfSessionInput }
  | { ok: false; message: string; details?: { field: string; message: string }[] };

export interface SpotRecommendationEntry {
  spot: Spot;
  surfScore: number;
  surfLabel: string;
  waterQualityScore: number | null;
  waterQualityLabel: string;
  waveHeightM: number;
  wavePeriodS: number;
  windKmh: number;
  windOrientationLabel: string;
  rainMm24h: number | null;
  recentSymptomsCount: number;
  hazardousWasteCount: number;
  avoidReason: string | null;
  distanceKm: number | null;
  fitScore: number;
}

export interface SurfRecommendationResult {
  summary: string;
  recommended: SpotRecommendationEntry | null;
  avoid: SpotRecommendationEntry | null;
  ranked: SpotRecommendationEntry[];
}

const ZONE_KEYWORDS: Record<string, string[]> = {
  landes: ['hossegor', 'seignosse'],
  basque: ['biarritz', 'anglet', 'guethary'],
  'pays basque': ['biarritz', 'anglet', 'guethary'],
  pyrenees: ['biarritz', 'anglet', 'guethary'],
  gironde: ['lacanau'],
  medoc: ['lacanau'],
  bretagne: ['plomeur'],
  finistere: ['plomeur'],
};

export function normalizeSpotText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  return tokens.length > 0 && tokens.every((t) => haystack.includes(t));
}

export function resolveSpot(query: string, spots: readonly Spot[]): SpotResolution {
  const norm = normalizeSpotText(query);
  if (!norm) return { status: 'not_found' };

  const exactId = spots.find((s) => s.id === query.trim() || normalizeSpotText(s.id) === norm);
  if (exactId) return { status: 'found', spot: exactId };

  const exactLabel = spots.find(
    (s) =>
      normalizeSpotText(s.name) === norm ||
      normalizeSpotText(`${s.city} ${s.name}`) === norm ||
      normalizeSpotText(`${s.name} ${s.city}`) === norm,
  );
  if (exactLabel) return { status: 'found', spot: exactLabel };

  const tokens = norm.split(' ').filter(Boolean);
  const partialMatches = spots.filter((s) => {
    const full = normalizeSpotText(`${s.id} ${s.city} ${s.name}`);
    return full.includes(norm) || matchesAllTokens(full, tokens);
  });

  if (partialMatches.length === 1) return { status: 'found', spot: partialMatches[0] };
  if (partialMatches.length > 1) return { status: 'ambiguous', candidates: partialMatches };
  return { status: 'not_found' };
}

export function findZoneSpots(zone: string | undefined, spots: readonly Spot[]): Spot[] {
  if (!zone?.trim()) return [...spots];
  const norm = normalizeSpotText(zone);
  for (const [keyword, cityPrefixes] of Object.entries(ZONE_KEYWORDS)) {
    if (norm.includes(keyword)) {
      return spots.filter((s) => cityPrefixes.some((p) => normalizeSpotText(s.city).includes(p)));
    }
  }
  const direct = spots.filter((s) => {
    const full = normalizeSpotText(`${s.id} ${s.city} ${s.name}`);
    return full.includes(norm) || norm.includes(normalizeSpotText(s.city));
  });
  return direct;
}

function resolveSessionSchedule(
  input: LogSessionCandidateInput,
  now: Date,
): { date: string; startTime: string; endTime: string; durationMin: number } {
  const date = input.date?.trim() || formatLocalDate(now);
  if (input.startTime && input.endTime) {
    const durationMin = input.durationMin ?? computeDurationMin(input.startTime, input.endTime) ?? 0;
    return { date, startTime: input.startTime, endTime: input.endTime, durationMin };
  }
  const duration = input.durationMin ?? 60;
  if (input.endTime) {
    return { date, ...computeTimeRangeFromEnd(input.endTime, duration) };
  }
  if (input.startTime) {
    const startParts = computeTimeRangeFromEnd(input.startTime, 1);
    const startMin = Number(startParts.endTime.slice(0, 2)) * 60 + Number(startParts.endTime.slice(3, 5));
    const clampedDuration = Math.max(1, Math.min(23 * 60 + 59 - startMin, Math.round(duration)));
    const endTotal = startMin + clampedDuration;
    const endTime = `${String(Math.floor(endTotal / 60)).padStart(2, '0')}:${String(endTotal % 60).padStart(2, '0')}`;
    return { date, startTime: input.startTime, endTime, durationMin: clampedDuration };
  }
  return buildQuickTimeRange(now, duration);
}

function normalizeCrowd(crowd: LogSessionCandidateInput['crowd']): SurfSessionInput['crowd'] {
  return {
    bathers: crowd?.bathers ?? 0,
    practitioners: crowd?.practitioners ?? 0,
    fishingBoats: crowd?.fishingBoats ?? 0,
    leisureBoats: crowd?.leisureBoats ?? 0,
    sailBoats: crowd?.sailBoats ?? 0,
  };
}

export function buildSessionCandidate(
  input: LogSessionCandidateInput,
  spots: readonly Spot[],
  now = new Date(),
): SessionBuildResult {
  const spotRes = resolveSpot(input.spot, spots);
  if (spotRes.status === 'not_found') {
    const list = spots.map((s) => `${s.name} (${s.city})`).join(', ');
    return { ok: false, message: `Spot inconnu : "${input.spot}". Spots disponibles : ${list}.` };
  }
  if (spotRes.status === 'ambiguous') {
    const choices = spotRes.candidates.map((s) => `${s.name} (${s.city}, id: ${s.id})`).join(' ; ');
    return { ok: false, message: `Plusieurs spots correspondent à "${input.spot}" : ${choices}. Précisez lequel.` };
  }

  const schedule = resolveSessionSchedule(input, now);
  const rawCandidate = {
    spotId: spotRes.spot.id,
    waterman: input.waterman?.trim() || 'Waterman MCP',
    practice: input.practice ?? 'surf',
    date: schedule.date,
    startTime: schedule.startTime,
    endTime: schedule.endTime,
    durationMin: schedule.durationMin,
    crowd: normalizeCrowd(input.crowd),
    products: input.products ?? [],
    waste: input.waste ?? [],
    symptoms: input.symptoms ?? [],
    notes: input.notes,
  };

  const parsed = parseSessionInput(rawCandidate);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.errors.map((e) => `${e.field} : ${e.message}`).join(' | '),
      details: parsed.errors,
    };
  }
  return { ok: true, spot: spotRes.spot, sessionInput: parsed.data };
}

function buildAvoidReason(
  waterScore: number | null,
  recentSymptomsCount: number,
  hazardousWasteCount: number,
  rainMm24h: number | null,
  waveHeightM: number,
  level: SurfLevel,
): string | null {
  const issues: string[] = [];
  if (recentSymptomsCount > 0) {
    const suffix = rainMm24h !== null && rainMm24h >= 5 ? ' après la pluie' : '';
    issues.push(`${recentSymptomsCount} fiche${recentSymptomsCount > 1 ? 's' : ''} signalent des symptômes${suffix}`);
  }
  if (hazardousWasteCount > 0) {
    issues.push(`${hazardousWasteCount} déchet(s) sanitaire(s) ou hydrocarbure(s) récent(s)`);
  }
  if (waterScore !== null && waterScore < 50) {
    issues.push(`qualité d’eau dégradée (${waterScore}/100)`);
  }
  if (level === 'debutant' && waveHeightM >= 1.8) {
    issues.push(`vagues trop grosses pour débutant (${waveHeightM.toFixed(1)} m)`);
  }
  return issues.length > 0 ? issues.join(' et ') : null;
}

function computeLevelBonus(waveHeightM: number, surfScore: number, level: SurfLevel): number {
  if (level === 'debutant') {
    if (waveHeightM >= 0.5 && waveHeightM <= 1.3) return 1.5;
    if (waveHeightM >= 1.8) return -3;
    return 0;
  }
  if (level === 'confirme') {
    return waveHeightM >= 1.2 && surfScore >= 3 ? 1.5 : 0;
  }
  return surfScore >= 2 ? 0.5 : 0;
}

function resolveReferencePoint(position: string | undefined, spots: readonly Spot[]): Spot | null {
  if (!position?.trim()) return null;
  const res = resolveSpot(position, spots);
  if (res.status === 'found') return res.spot;
  const zoneSpots = findZoneSpots(position, spots);
  return zoneSpots[0] ?? null;
}

export function recommendSurfSpots(
  spots: readonly Spot[],
  conditionsBySpot: ReadonlyMap<string, Conditions>,
  sessionsBySpot: ReadonlyMap<string, SurfSession[]>,
  options: { position?: string; level?: SurfLevel } = {},
  now = new Date(),
): SurfRecommendationResult {
  const level = options.level ?? 'intermediaire';
  const refSpot = resolveReferencePoint(options.position, spots);

  const entries: SpotRecommendationEntry[] = spots
    .map((spot): SpotRecommendationEntry | null => {
      const conditions = conditionsBySpot.get(spot.id);
      if (!conditions) return null;
      const sessions = sessionsBySpot.get(spot.id) ?? [];
      const surf = computeSurfScore(conditions);
      const stats = computeSpotStats(spot.id, sessions, conditions, now);
      const alerts = summarizeSpotReports(sessions, now, 5);
      const waterBadge = classifyWaterQuality(stats.waterQualityScore);
      const avoidReason = buildAvoidReason(
        stats.waterQualityScore,
        alerts.recentSymptomsCount,
        alerts.hazardousWasteCount,
        conditions.rainMm24h,
        conditions.waveHeightM,
        level,
      );
      const distanceKm = refSpot ? Math.round(haversineKm(refSpot.lat, refSpot.lon, spot.lat, spot.lon)) : null;
      const waterBonus = stats.waterQualityScore !== null ? stats.waterQualityScore / 50 : 0.8;
      const distancePenalty = distanceKm !== null ? Math.min(2, distanceKm / 120) : 0;
      const healthPenalty = avoidReason ? 6 : 0;
      const fitScore =
        surf.score + computeLevelBonus(conditions.waveHeightM, surf.score, level) + waterBonus - distancePenalty - healthPenalty;

      return {
        spot,
        surfScore: surf.score,
        surfLabel: surf.label,
        waterQualityScore: stats.waterQualityScore,
        waterQualityLabel: waterBadge.shortLabel,
        waveHeightM: conditions.waveHeightM,
        wavePeriodS: conditions.wavePeriodS,
        windKmh: conditions.windKmh,
        windOrientationLabel: surf.windOrientationLabel,
        rainMm24h: conditions.rainMm24h,
        recentSymptomsCount: alerts.recentSymptomsCount,
        hazardousWasteCount: alerts.hazardousWasteCount,
        avoidReason,
        distanceKm,
        fitScore: Math.round(fitScore * 100) / 100,
      };
    })
    .filter((entry): entry is SpotRecommendationEntry => entry !== null)
    .sort((a, b) => b.fitScore - a.fitScore);

  const recommended = entries.find((e) => e.avoidReason === null) ?? entries[0] ?? null;
  const avoid = entries.find((e) => e.avoidReason !== null && e.spot.id !== recommended?.spot.id) ?? null;

  let summary = 'Aucun spot disponible pour le moment.';
  if (recommended && avoid) {
    summary = `Va à ${recommended.spot.name} (${recommended.spot.city} : ${recommended.surfScore}/5 ${recommended.surfLabel}, ${recommended.waveHeightM.toFixed(1)} m, eau ${recommended.waterQualityScore ?? 'n.d.'}/100), évite ${avoid.spot.name} (${avoid.spot.city}) : ${avoid.avoidReason}.`;
  } else if (recommended) {
    summary = `Va à ${recommended.spot.name} (${recommended.spot.city} : ${recommended.surfScore}/5 ${recommended.surfLabel}, ${recommended.waveHeightM.toFixed(1)} m, vent ${recommended.windOrientationLabel.toLowerCase()}). Aucun signalement sanitaire critique ailleurs.`;
  }

  return { summary, recommended, avoid, ranked: entries };
}
