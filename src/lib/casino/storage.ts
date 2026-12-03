import type { BluffDirection } from './croupier';

export const STORAGE_KEY = 'lineup-casino-v1';
export const DEFAULT_WATERMAN = 'Surfeur Anonyme';
export const WELCOME_TOKENS = 30;

export type BetChoice = 'follow' | 'fold';

export interface StoredTokenAward {
  tokens: number;
  reasons: string[];
  isDuplicate?: boolean;
  capped?: boolean;
  offSeason?: boolean;
}

export interface SessionSignature {
  id: string;
  spotId: string;
  waterman: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface SpotBet {
  id: string;
  spotId: string;
  spotName: string;
  waterman: string;
  choice: BetChoice;
  croupierMessage: string;
  isBluff: boolean;
  bluffDirection: BluffDirection;
  bluffRevealExplanation: string;
  wavePercent: number;
  healthRiskPercent: number;
  createdAt: string;
  resolvedAt?: string;
  bonusTokensAwarded?: number;
}

export interface TokenTransaction {
  id: string;
  at: string;
  amount: number;
  label: string;
}

export interface WatermanWallet {
  waterman: string;
  tokens: number;
  dailyEarned: Record<string, number>;
  rewardedSessions: Record<string, StoredTokenAward>;
  sessionSignatures: SessionSignature[];
  collection: Record<string, number>;
  jackpotsClaimed: string[];
  bets: SpotBet[];
  lastRouletteDate?: string;
  lastRouletteSpotId?: string;
  transactions: TokenTransaction[];
}

export interface CasinoStorageState {
  activeWaterman: string;
  soundEnabled: boolean;
  profiles: Record<string, WatermanWallet>;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function normalizeWatermanKey(name: string): string {
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed.toLowerCase() : DEFAULT_WATERMAN.toLowerCase();
}

export function displayWatermanName(name: string): string {
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_WATERMAN;
}

export function createEmptyWallet(waterman: string, nowIso = new Date().toISOString()): WatermanWallet {
  const displayName = displayWatermanName(waterman);
  return {
    waterman: displayName,
    tokens: WELCOME_TOKENS,
    dailyEarned: {},
    rewardedSessions: {},
    sessionSignatures: [],
    collection: {},
    jackpotsClaimed: [],
    bets: [],
    transactions: [
      {
        id: 'welcome',
        at: nowIso,
        amount: WELCOME_TOKENS,
        label: 'Mise de départ offerte pour découvrir la table',
      },
    ],
  };
}

export function createInitialStorageState(): CasinoStorageState {
  const key = normalizeWatermanKey(DEFAULT_WATERMAN);
  return {
    activeWaterman: DEFAULT_WATERMAN,
    soundEnabled: false,
    profiles: {
      [key]: createEmptyWallet(DEFAULT_WATERMAN),
    },
  };
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readCasinoState(storage: StorageLike | null = getDefaultStorage()): CasinoStorageState {
  if (!storage) return createInitialStorageState();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStorageState();
    const parsed = JSON.parse(raw) as Partial<CasinoStorageState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profiles) {
      return createInitialStorageState();
    }
    return {
      activeWaterman: typeof parsed.activeWaterman === 'string' ? parsed.activeWaterman : DEFAULT_WATERMAN,
      soundEnabled: parsed.soundEnabled === true,
      profiles: parsed.profiles,
    };
  } catch {
    return createInitialStorageState();
  }
}

export function writeCasinoState(state: CasinoStorageState, storage: StorageLike | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore les erreurs de quota localStorage en navigation privée.
  }
}

export function getOrCreateWallet(
  state: CasinoStorageState,
  waterman: string,
  nowIso = new Date().toISOString(),
): { state: CasinoStorageState; wallet: WatermanWallet; key: string } {
  const key = normalizeWatermanKey(waterman);
  const existing = state.profiles[key];
  if (existing) {
    return { state, wallet: existing, key };
  }
  const wallet = createEmptyWallet(waterman, nowIso);
  const nextState: CasinoStorageState = {
    ...state,
    profiles: {
      ...state.profiles,
      [key]: wallet,
    },
  };
  return { state: nextState, wallet, key };
}

export function updateWallet(
  state: CasinoStorageState,
  waterman: string,
  updater: (wallet: WatermanWallet) => WatermanWallet,
  setActive = true,
): CasinoStorageState {
  const { state: base, wallet, key } = getOrCreateWallet(state, waterman);
  const updated = updater(wallet);
  return {
    ...base,
    activeWaterman: setActive ? updated.waterman : base.activeWaterman,
    profiles: {
      ...base.profiles,
      [key]: updated,
    },
  };
}

export function appendTransaction(
  transactions: readonly TokenTransaction[],
  amount: number,
  label: string,
  at = new Date().toISOString(),
): TokenTransaction[] {
  const entry: TokenTransaction = {
    id: `tx-${at}-${Math.random().toString(36).slice(2, 7)}`,
    at,
    amount,
    label,
  };
  return [entry, ...transactions].slice(0, 30);
}
