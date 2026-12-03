import { fetchConditions } from '../conditions';
import { MOCK_SPOTS } from '../mocks/spots';
import { computeSpotStats } from '../stats';
import type {
  AuditDecision,
  AuditDecisionInput,
  Conditions,
  ExportFormat,
  SessionFilter,
  SessionSource,
  Spot,
  SpotStats,
  SurfSession,
  SurfSessionInput,
} from '../types';
import { toCsvRows } from './csv';
import { getRepository } from './store';

/**
 * Seule porte d'accès aux données de l'application.
 * Les pages, routes API et le serveur MCP passent TOUS par ces fonctions.
 */

export async function listSpots(): Promise<Spot[]> {
  return MOCK_SPOTS;
}

export async function getSpot(id: string): Promise<Spot | undefined> {
  return MOCK_SPOTS.find((s) => s.id === id);
}

export async function getConditions(spotId: string): Promise<Conditions | undefined> {
  const spot = await getSpot(spotId);
  return spot ? fetchConditions(spot) : undefined;
}

function newId(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createSession(input: SurfSessionInput, source: SessionSource = 'form'): Promise<SurfSession> {
  const session: SurfSession = { ...input, id: newId(), source, createdAt: new Date().toISOString() };
  await getRepository().insertSession(session);
  return session;
}

function sameText(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

type Predicate = (session: SurfSession, filter: SessionFilter, spots: Spot[]) => boolean;

/** Un prédicat par critère : un critère absent laisse passer la session. */
const FILTER_PREDICATES: Predicate[] = [
  (s, f) => !f.spotId || s.spotId === f.spotId,
  (s, f) => !f.waterman || sameText(s.waterman, f.waterman),
  (s, f) => !f.practice || s.practice === f.practice,
  (s, f) => !f.from || s.date >= f.from,
  (s, f) => !f.to || s.date <= f.to,
  (s, f, spots) => {
    if (!f.city) return true;
    const city = spots.find((spot) => spot.id === s.spotId)?.city;
    return city !== undefined && sameText(city, f.city);
  },
];

export function matchesFilter(session: SurfSession, filter: SessionFilter, spots: Spot[] = MOCK_SPOTS): boolean {
  return FILTER_PREDICATES.every((predicate) => predicate(session, filter, spots));
}

export async function listSessions(filter: SessionFilter = {}): Promise<SurfSession[]> {
  const sessions = await getRepository().listSessions(filter);
  return sessions.filter((s) => matchesFilter(s, filter));
}

export async function getSpotStats(spotId: string, now = new Date()): Promise<SpotStats> {
  const sessions = await listSessions({ spotId });
  const conditions = (await getConditions(spotId)) ?? null;
  return computeSpotStats(spotId, sessions, conditions, now);
}

export async function exportSessions(filter: SessionFilter, format: ExportFormat): Promise<string> {
  const sessions = await listSessions(filter);
  return format === 'json' ? JSON.stringify(sessions) : toCsvRows(sessions).join('\n');
}

export async function addAuditDecision(input: AuditDecisionInput): Promise<AuditDecision> {
  const decision: AuditDecision = { ...input, id: newId(), at: new Date().toISOString() };
  await getRepository().insertDecision(decision);
  return decision;
}

export async function listAuditDecisions(spotId?: string): Promise<AuditDecision[]> {
  return getRepository().listDecisions(spotId);
}
