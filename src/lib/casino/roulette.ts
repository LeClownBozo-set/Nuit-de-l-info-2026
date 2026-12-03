import type { Spot } from '../types';
import {
  appendTransaction,
  getOrCreateWallet,
  readCasinoState,
  updateWallet,
  writeCasinoState,
  type CasinoStorageState,
  type StorageLike,
} from './storage';
import { MAX_DAILY_TOKENS } from './tokens';

const ROULETTE_CALLS = [
  'Numéro gagnant sur le tapis bleu !',
  'La bille s’arrête sur ce line-up aujourd’hui !',
  'Coup du jour recommandé par la maison Surfrider !',
  'Faites vos jeux sur ce spot côtier !',
] as const;

export const ROULETTE_REWARDS = [10, 15, 20] as const;

export interface RoulettePick {
  spot: Spot;
  spotIndex: number;
  bonusTokens: number;
  croupierCall: string;
}

export interface SpinRouletteResult {
  ok: boolean;
  alreadySpunToday: boolean;
  spot: Spot | null;
  spotIndex: number;
  bonusTokens: number;
  message: string;
  state: CasinoStorageState;
}

export function pickSpotOfTheDay(spots: readonly Spot[], rand: () => number = Math.random): RoulettePick {
  if (spots.length === 0) {
    throw new Error('Aucun spot disponible pour la roulette.');
  }
  const spotIndex = Math.min(spots.length - 1, Math.floor(rand() * spots.length));
  const rewardIdx = Math.min(ROULETTE_REWARDS.length - 1, Math.floor(rand() * ROULETTE_REWARDS.length));
  const callIdx = Math.min(ROULETTE_CALLS.length - 1, Math.floor(rand() * ROULETTE_CALLS.length));

  return {
    spot: spots[spotIndex],
    spotIndex,
    bonusTokens: ROULETTE_REWARDS[rewardIdx],
    croupierCall: ROULETTE_CALLS[callIdx],
  };
}

export function spinDailySpotRoulette(
  waterman: string,
  spots: readonly Spot[],
  options: { storage?: StorageLike | null; rand?: () => number; now?: Date } = {},
): SpinRouletteResult {
  const now = options.now ?? new Date();
  const today = now.toISOString().slice(0, 10);
  const nowIso = now.toISOString();
  const state = readCasinoState(options.storage);

  if (spots.length === 0) {
    return {
      ok: false,
      alreadySpunToday: false,
      spot: null,
      spotIndex: -1,
      bonusTokens: 0,
      message: 'Aucun spot disponible.',
      state,
    };
  }

  const { wallet } = getOrCreateWallet(state, waterman, nowIso);
  if (wallet.lastRouletteDate === today && wallet.lastRouletteSpotId) {
    const existingIdx = Math.max(
      0,
      spots.findIndex((s) => s.id === wallet.lastRouletteSpotId),
    );
    const existingSpot = spots[existingIdx] ?? spots[0];
    return {
      ok: false,
      alreadySpunToday: true,
      spot: existingSpot,
      spotIndex: existingIdx,
      bonusTokens: 0,
      message: `Roulette déjà tournée aujourd’hui : votre spot du jour est ${existingSpot.name} (${existingSpot.city}).`,
      state,
    };
  }

  const pick = pickSpotOfTheDay(spots, options.rand);
  const dailyAlready = wallet.dailyEarned[today] ?? 0;
  const remaining = Math.max(0, MAX_DAILY_TOKENS - dailyAlready);
  const grantedTokens = Math.min(pick.bonusTokens, remaining);

  const nextState = updateWallet(state, waterman, (current) => ({
    ...current,
    tokens: current.tokens + grantedTokens,
    dailyEarned: {
      ...current.dailyEarned,
      [today]: (current.dailyEarned[today] ?? 0) + grantedTokens,
    },
    lastRouletteDate: today,
    lastRouletteSpotId: pick.spot.id,
    transactions:
      grantedTokens > 0
        ? appendTransaction(
            current.transactions,
            grantedTokens,
            `Roulette du jour : ${pick.spot.name}`,
            nowIso,
          )
        : current.transactions,
  }));

  writeCasinoState(nextState, options.storage);

  return {
    ok: true,
    alreadySpunToday: false,
    spot: pick.spot,
    spotIndex: pick.spotIndex,
    bonusTokens: grantedTokens,
    message: `${pick.croupierCall} ${pick.spot.name} (${pick.spot.city}) — +${grantedTokens} jetons !`,
    state: nextState,
  };
}
