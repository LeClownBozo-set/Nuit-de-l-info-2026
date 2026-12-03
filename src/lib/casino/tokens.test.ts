import { describe, expect, it } from 'vitest';
import { generateMockSessions } from '../mocks/sessions';
import type { SurfSession } from '../types';
import { getOrCreateWallet, readCasinoState, WELCOME_TOKENS, type StorageLike } from './storage';
import {
  awardTokens,
  BASE_SESSION_TOKENS,
  COMPLETE_SHEET_BONUS,
  isDuplicateSession,
  isOffSeasonDate,
  MAX_DAILY_TOKENS,
  OFF_SEASON_BONUS,
  REGULARITY_BONUS_2,
  REGULARITY_BONUS_4,
} from './tokens';

function makeSession(overrides: Partial<SurfSession> = {}): SurfSession {
  return {
    id: 's-1',
    spotId: 'biarritz-cote-des-basques',
    waterman: 'Maïa',
    practice: 'surf',
    date: '2026-07-15', // été (en saison)
    startTime: '10:00',
    endTime: '11:30',
    durationMin: 90,
    crowd: { bathers: 10, practitioners: 15, fishingBoats: 0, leisureBoats: 0, sailBoats: 1 },
    products: [],
    waste: [],
    symptoms: [],
    source: 'form',
    createdAt: '2026-07-15T11:35:00.000Z',
    ...overrides,
  };
}

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('awardTokens — barème, hors saison, régularité, plafond et doublons', () => {
  it('donne des jetons pour une fiche mock valide (compatibilité socle)', () => {
    expect(awardTokens(generateMockSessions(1)[0], { persist: false }).tokens).toBeGreaterThan(0);
  });

  it('attribue le barème de base en été sans observations et ajoute les bonus complète + hors saison', () => {
    const summerMinimal = makeSession({ date: '2026-07-15' });
    const summerRes = awardTokens(summerMinimal, { persist: false });
    expect(summerRes.tokens).toBe(BASE_SESSION_TOKENS);
    expect(summerRes.offSeason).toBe(false);

    const winterComplete = makeSession({
      id: 's-winter',
      date: '2026-12-03',
      products: ['creme-solaire'],
      waste: [{ type: 'plastique', count: 2 }],
    });
    const winterRes = awardTokens(winterComplete, { persist: false });
    expect(winterRes.tokens).toBe(BASE_SESSION_TOKENS + COMPLETE_SHEET_BONUS + OFF_SEASON_BONUS);
    expect(winterRes.offSeason).toBe(true);
  });

  it('détecte correctement les dates hors saison (octobre à mai)', () => {
    expect(isOffSeasonDate('2026-12-03')).toBe(true);
    expect(isOffSeasonDate('2026-02-10')).toBe(true);
    expect(isOffSeasonDate('2026-05-31')).toBe(true);
    expect(isOffSeasonDate('2026-06-01')).toBe(false);
    expect(isOffSeasonDate('2026-08-15')).toBe(false);
    expect(isOffSeasonDate('2026-10-01')).toBe(true);
  });

  it('accorde le bonus de régularité selon les jours actifs sur 14 jours', () => {
    const current = makeSession({ id: 's-cur', date: '2026-07-15' });
    const onePrior = [makeSession({ id: 's-p1', date: '2026-07-12' })];
    const threePriors = [
      makeSession({ id: 's-p1', date: '2026-07-12' }),
      makeSession({ id: 's-p2', date: '2026-07-09' }),
      makeSession({ id: 's-p3', date: '2026-07-04' }),
    ];

    expect(awardTokens(current, { persist: false, existingSessions: onePrior }).tokens).toBe(
      BASE_SESSION_TOKENS + REGULARITY_BONUS_2,
    );
    expect(awardTokens(current, { persist: false, existingSessions: threePriors }).tokens).toBe(
      BASE_SESSION_TOKENS + REGULARITY_BONUS_4,
    );
  });

  it('donne 0 jeton pour une fiche en double (même waterman, spot et créneau)', () => {
    const first = makeSession({ id: 's-1', startTime: '10:00', endTime: '11:30' });
    const overlapping = makeSession({
      id: 's-2',
      waterman: ' maïa ',
      startTime: '11:00',
      endTime: '12:00',
    });
    const otherSlot = makeSession({ id: 's-3', startTime: '15:00', endTime: '16:00' });

    expect(isDuplicateSession(overlapping, [first])).toBe(true);
    expect(isDuplicateSession(otherSlot, [first])).toBe(false);

    const dupAward = awardTokens(overlapping, { persist: false, existingSessions: [first] });
    expect(dupAward.tokens).toBe(0);
    expect(dupAward.isDuplicate).toBe(true);
  });

  it('applique le plafond quotidien anti-farming', () => {
    const session = makeSession({ date: '2026-12-03', notes: 'Belle session hivernale' });
    const res = awardTokens(session, {
      persist: false,
      dailyTokensAlreadyEarned: MAX_DAILY_TOKENS - 12,
    });
    expect(res.tokens).toBe(12);
    expect(res.capped).toBe(true);
  });

  it('persiste dans localStorage par pseudo de waterman de façon idempotente et bloque les doublons', () => {
    const storage = createMemoryStorage();
    const s1 = makeSession({ id: 's-a', date: '2026-12-03', notes: 'Houle propre' });

    const first = awardTokens(s1, { storage });
    const secondRenderSameId = awardTokens(s1, { storage });
    expect(secondRenderSameId).toEqual(first);

    // Vérifie que le solde n'a été crédité qu'une seule fois
    const stateAfterFirst = readCasinoState(storage);
    const wallet = getOrCreateWallet(stateAfterFirst, 'Maïa').wallet;
    expect(wallet.tokens).toBe(WELCOME_TOKENS + first.tokens);

    // Une deuxième fiche (nouvel id) sur le même créneau vaut 0 jeton
    const duplicate = makeSession({ id: 's-b', date: '2026-12-03', startTime: '10:15', endTime: '11:15' });
    const dupRes = awardTokens(duplicate, { storage });
    expect(dupRes.tokens).toBe(0);
    expect(dupRes.isDuplicate).toBe(true);
  });
});
