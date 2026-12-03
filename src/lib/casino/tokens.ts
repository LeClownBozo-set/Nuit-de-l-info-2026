import type { SurfSession } from '../types';
import {
  appendTransaction,
  getOrCreateWallet,
  normalizeWatermanKey,
  readCasinoState,
  updateWallet,
  writeCasinoState,
  type SessionSignature,
  type StorageLike,
  type StoredTokenAward,
} from './storage';

export const BASE_SESSION_TOKENS = 15;
export const COMPLETE_SHEET_BONUS = 10;
export const OFF_SEASON_BONUS = 15;
export const REGULARITY_BONUS_2 = 10;
export const REGULARITY_BONUS_4 = 15;
export const MAX_DAILY_TOKENS = 100;
const MS_PER_DAY = 86_400_000;

export interface TokenAward extends StoredTokenAward {
  tokens: number;
  reasons: string[];
  isDuplicate?: boolean;
  capped?: boolean;
  offSeason?: boolean;
}

export interface TokenCalculationContext {
  existingSessions?: readonly SessionSignature[];
  dailyTokensAlreadyEarned?: number;
}

export interface AwardTokensOptions extends TokenCalculationContext {
  persist?: boolean;
  storage?: StorageLike | null;
}

function timeToMinutes(hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function slotsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  if (aStart === bStart && aEnd === bEnd) return true;
  const s1 = timeToMinutes(aStart);
  const e1 = timeToMinutes(aEnd);
  const s2 = timeToMinutes(bStart);
  const e2 = timeToMinutes(bEnd);
  if (s1 === null || e1 === null || s2 === null || e2 === null) {
    return aStart === bStart;
  }
  return s1 < e2 && s2 < e1;
}

/**
 * Détection des fiches en double alignée sur la règle Surfrider / Data Detective (personne 4) :
 * même waterman, même spot, même date et créneau horaire identique ou chevauchant.
 */
export function isDuplicateSession(
  candidate: SessionSignature,
  existing: readonly SessionSignature[],
): boolean {
  const candidateWaterman = normalizeWatermanKey(candidate.waterman);
  return existing.some((other) => {
    if (other.id === candidate.id) return false;
    if (other.spotId !== candidate.spotId) return false;
    if (other.date !== candidate.date) return false;
    if (normalizeWatermanKey(other.waterman) !== candidateWaterman) return false;
    return slotsOverlap(candidate.startTime, candidate.endTime, other.startTime, other.endTime);
  });
}

/**
 * La surveillance européenne des eaux de baignade ne couvre que l'été (juin à septembre).
 * D'octobre à mai, chaque fiche est dite « hors saison » et rapporte un bonus Surfrider.
 */
export function isOffSeasonDate(dateYmd: string): boolean {
  const match = /^\d{4}-(\d{2})-\d{2}$/.exec(dateYmd.trim());
  if (!match) return false;
  const month = Number(match[1]);
  return month < 6 || month > 9;
}

export function isCompleteSession(session: SurfSession): boolean {
  if (session.durationMin <= 0 || session.waterman.trim().length === 0) return false;
  const hasObservations =
    session.products.length > 0 ||
    session.waste.length > 0 ||
    session.symptoms.length > 0 ||
    Boolean(session.notes?.trim());
  return hasObservations;
}

export function countRecentActiveDays(
  session: SessionSignature,
  existing: readonly SessionSignature[],
): number {
  const targetMs = Date.parse(`${session.date}T00:00:00Z`);
  if (!Number.isFinite(targetMs)) return 0;

  const watermanKey = normalizeWatermanKey(session.waterman);
  const distinctDays = new Set<string>();

  for (const item of existing) {
    if (item.id === session.id) continue;
    if (normalizeWatermanKey(item.waterman) !== watermanKey) continue;
    if (item.date === session.date) continue;
    const itemMs = Date.parse(`${item.date}T00:00:00Z`);
    if (!Number.isFinite(itemMs)) continue;
    const diffDays = (targetMs - itemMs) / MS_PER_DAY;
    if (diffDays > 0 && diffDays <= 14) {
      distinctDays.add(item.date);
    }
  }

  return distinctDays.size;
}

/**
 * Calcul pur du barème de jetons (sans effet de bord).
 */
export function calculateTokenAward(
  session: SurfSession,
  context: TokenCalculationContext = {},
): TokenAward {
  if (session.durationMin <= 0) {
    return { tokens: 0, reasons: ['Durée invalide : aucun jeton attribué'], isDuplicate: false };
  }

  const existing = context.existingSessions ?? [];
  if (isDuplicateSession(session, existing)) {
    return {
      tokens: 0,
      reasons: ['Fiche en double détectée (même waterman, spot et créneau) : 0 jeton'],
      isDuplicate: true,
    };
  }

  let total = BASE_SESSION_TOKENS;
  const reasons: string[] = [`Fiche post-session validée (+${BASE_SESSION_TOKENS})`];

  if (isCompleteSession(session)) {
    total += COMPLETE_SHEET_BONUS;
    reasons.push(`Fiche complète avec observations (+${COMPLETE_SHEET_BONUS})`);
  }

  const offSeason = isOffSeasonDate(session.date);
  if (offSeason) {
    total += OFF_SEASON_BONUS;
    reasons.push(`Bonus fiche hors saison Surfrider (+${OFF_SEASON_BONUS})`);
  }

  const priorDays = countRecentActiveDays(session, existing);
  if (priorDays >= 3) {
    total += REGULARITY_BONUS_4;
    reasons.push(`Bonus de grande régularité : ${priorDays + 1} jours sur 14 j (+${REGULARITY_BONUS_4})`);
  } else if (priorDays >= 1) {
    total += REGULARITY_BONUS_2;
    reasons.push(`Bonus de régularité : ${priorDays + 1} jours sur 14 j (+${REGULARITY_BONUS_2})`);
  }

  const alreadyEarned = Math.max(0, context.dailyTokensAlreadyEarned ?? 0);
  const remaining = Math.max(0, MAX_DAILY_TOKENS - alreadyEarned);
  const capped = total > remaining;
  const finalTokens = Math.min(total, remaining);

  if (capped) {
    reasons.push(`Plafond quotidien anti-farming (${MAX_DAILY_TOKENS} jetons/jour) appliqué`);
  }

  return {
    tokens: finalTokens,
    reasons,
    isDuplicate: false,
    capped,
    offSeason,
  };
}

function toSignature(session: SurfSession): SessionSignature {
  return {
    id: session.id,
    spotId: session.spotId,
    waterman: session.waterman,
    date: session.date,
    startTime: session.startTime,
    endTime: session.endTime,
  };
}

/**
 * Attribue les jetons d'une fiche post-session (point de raccordement personne 3).
 * Côté navigateur, persiste de manière idempotente dans localStorage par pseudo de waterman.
 */
export function awardTokens(session: SurfSession, options: AwardTokensOptions = {}): TokenAward {
  const shouldPersist = options.persist ?? (typeof window !== 'undefined' || options.storage !== undefined);
  if (!shouldPersist) {
    return calculateTokenAward(session, options);
  }

  const state = readCasinoState(options.storage);
  const { wallet } = getOrCreateWallet(state, session.waterman);

  const alreadyRewarded = wallet.rewardedSessions[session.id];
  if (alreadyRewarded) {
    return alreadyRewarded;
  }

  const combinedHistory = [...wallet.sessionSignatures, ...(options.existingSessions ?? [])];
  const dailyAlreadyEarned = options.dailyTokensAlreadyEarned ?? wallet.dailyEarned[session.date] ?? 0;

  const award = calculateTokenAward(session, {
    existingSessions: combinedHistory,
    dailyTokensAlreadyEarned: dailyAlreadyEarned,
  });

  const nextState = updateWallet(state, session.waterman, (current) => ({
    ...current,
    tokens: current.tokens + award.tokens,
    dailyEarned: {
      ...current.dailyEarned,
      [session.date]: (current.dailyEarned[session.date] ?? 0) + award.tokens,
    },
    rewardedSessions: {
      ...current.rewardedSessions,
      [session.id]: award,
    },
    sessionSignatures: award.isDuplicate
      ? current.sessionSignatures
      : [toSignature(session), ...current.sessionSignatures].slice(0, 100),
    transactions:
      award.tokens > 0
        ? appendTransaction(
            current.transactions,
            award.tokens,
            `Débrief ${session.spotId} (${session.date})`,
            session.createdAt,
          )
        : current.transactions,
  }));

  writeCasinoState(nextState, options.storage);
  return award;
}
