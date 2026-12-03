import type { SurfSession } from '../types';
import type { CroupierDeal } from './croupier';
import {
  appendTransaction,
  getOrCreateWallet,
  readCasinoState,
  updateWallet,
  writeCasinoState,
  type BetChoice,
  type CasinoStorageState,
  type SpotBet,
  type StorageLike,
} from './storage';
import { MAX_DAILY_TOKENS } from './tokens';

export interface ObservedDebriefOutcome {
  goodWavesFelt?: boolean;
  symptomsReported?: boolean;
  session?: SurfSession;
}

export interface ResolveBetResult {
  bet: SpotBet | null;
  bonusTokens: number;
  summary: string;
  criticalReadLesson: string;
  state: CasinoStorageState;
}

export function createSpotBet(deal: CroupierDeal, waterman: string, choice: BetChoice, now = new Date()): SpotBet {
  return {
    id: `bet-${deal.spotId}-${now.getTime().toString(36)}`,
    spotId: deal.spotId,
    spotName: deal.spotName,
    waterman,
    choice,
    croupierMessage: deal.message,
    isBluff: deal.isBluff,
    bluffDirection: deal.bluffDirection,
    bluffRevealExplanation: deal.bluffRevealExplanation,
    wavePercent: deal.odds.goodWaves.percent,
    healthRiskPercent: deal.odds.healthRisk.percent,
    createdAt: now.toISOString(),
  };
}

export function evaluateBetBonus(bet: SpotBet): { bonus: number; spottedBluff: boolean } {
  if (!bet.isBluff) {
    return { bonus: 5, spottedBluff: false };
  }
  const dodgedOptimisticBluff = bet.bluffDirection === 'optimistic' && bet.choice === 'fold';
  const defiedAlarmistBluff = bet.bluffDirection === 'alarmist' && bet.choice === 'follow';
  const spottedBluff = dodgedOptimisticBluff || defiedAlarmistBluff;
  return {
    bonus: spottedBluff ? 10 : 5,
    spottedBluff,
  };
}

export function buildDebriefSummary(bet: SpotBet, observed?: ObservedDebriefOutcome): string {
  const parts: string[] = [];
  parts.push(bet.choice === 'follow' ? 'Vous avez choisi « Je suis ».' : 'Vous avez choisi « Je me couche ».');

  if (observed?.session) {
    const s = observed.session;
    const symptomsTxt = s.symptoms.length > 0 ? `${s.symptoms.length} symptôme(s) noté(s)` : 'aucun symptôme signalé';
    const wasteCount = s.waste.reduce((acc, w) => acc + w.count, 0);
    parts.push(
      `Session du ${s.date} (${s.durationMin} min) : ${wasteCount} déchet(s) observé(s), ${symptomsTxt}.`,
    );
  } else if (observed?.goodWavesFelt !== undefined || observed?.symptomsReported !== undefined) {
    const waveTxt = observed.goodWavesFelt ? 'bonnes vagues ressenties' : 'vagues plutôt moyennes';
    const symTxt = observed.symptomsReported ? 'symptôme signalé' : 'aucun symptôme';
    parts.push(`Votre ressenti réel : ${waveTxt}, ${symTxt}.`);
  } else {
    parts.push(
      `Cotes réelles enregistrées à la donne : ${bet.wavePercent} % de bonnes vagues, ${bet.healthRiskPercent} % de risque sanitaire.`,
    );
  }

  return parts.join(' ');
}

export function placeSpotBet(
  deal: CroupierDeal,
  waterman: string,
  choice: BetChoice,
  storage?: StorageLike | null,
  now = new Date(),
): { bet: SpotBet; state: CasinoStorageState } {
  const state = readCasinoState(storage);
  const bet = createSpotBet(deal, waterman, choice, now);

  const nextState = updateWallet(state, waterman, (wallet) => ({
    ...wallet,
    bets: [bet, ...wallet.bets].slice(0, 40),
  }));

  writeCasinoState(nextState, storage);
  return { bet, state: nextState };
}

export function resolveSpotBet(
  betId: string,
  waterman: string,
  observed?: ObservedDebriefOutcome,
  storage?: StorageLike | null,
  now = new Date(),
): ResolveBetResult {
  const state = readCasinoState(storage);
  const { wallet } = getOrCreateWallet(state, waterman);
  const target = wallet.bets.find((b) => b.id === betId);

  if (!target) {
    return {
      bet: null,
      bonusTokens: 0,
      summary: 'Aucune mise en cours trouvée pour cette donne.',
      criticalReadLesson: '',
      state,
    };
  }

  if (target.resolvedAt) {
    return {
      bet: target,
      bonusTokens: target.bonusTokensAwarded ?? 0,
      summary: buildDebriefSummary(target, observed),
      criticalReadLesson: target.bluffRevealExplanation,
      state,
    };
  }

  const today = now.toISOString().slice(0, 10);
  const dailyAlready = wallet.dailyEarned[today] ?? 0;
  const remaining = Math.max(0, MAX_DAILY_TOKENS - dailyAlready);
  const { bonus, spottedBluff } = evaluateBetBonus(target);
  const grantedBonus = Math.min(bonus, remaining);

  const resolvedBet: SpotBet = {
    ...target,
    resolvedAt: now.toISOString(),
    bonusTokensAwarded: grantedBonus,
  };

  const label = spottedBluff
    ? `Bluff du croupier déjoué sur ${target.spotName}`
    : `Débrief croupier vérifié sur ${target.spotName}`;

  const nextState = updateWallet(state, waterman, (current) => ({
    ...current,
    tokens: current.tokens + grantedBonus,
    dailyEarned: {
      ...current.dailyEarned,
      [today]: (current.dailyEarned[today] ?? 0) + grantedBonus,
    },
    bets: current.bets.map((b) => (b.id === betId ? resolvedBet : b)),
    transactions:
      grantedBonus > 0
        ? appendTransaction(current.transactions, grantedBonus, label, now.toISOString())
        : current.transactions,
  }));

  writeCasinoState(nextState, storage);

  return {
    bet: resolvedBet,
    bonusTokens: grantedBonus,
    summary: buildDebriefSummary(resolvedBet, observed),
    criticalReadLesson: resolvedBet.bluffRevealExplanation,
    state: nextState,
  };
}
