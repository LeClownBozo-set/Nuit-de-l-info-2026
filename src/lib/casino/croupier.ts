import { askGemini } from '../ai';
import type { Spot } from '../types';
import type { SpotOddsResult } from './odds';

export const BLUFF_PROBABILITY = 0.25;

export type BluffDirection = 'optimistic' | 'alarmist' | 'none';

export interface CroupierDeal {
  spotId: string;
  spotName: string;
  message: string;
  isBluff: boolean;
  bluffDirection: BluffDirection;
  bluffRevealExplanation: string;
  usedAi: boolean;
  odds: SpotOddsResult;
  generatedAt: string;
}

export function shouldBluff(rand: () => number = Math.random): boolean {
  return rand() < BLUFF_PROBABILITY;
}

export function pickBluffDirection(odds: SpotOddsResult, rand: () => number = Math.random): 'optimistic' | 'alarmist' {
  // Exagère à contre-courant pour tester l'esprit critique, ou tire à pile ou face si équilibré.
  if (odds.goodWaves.probability < 0.45 || odds.healthRisk.probability >= 0.45) {
    return 'optimistic';
  }
  if (odds.goodWaves.probability >= 0.6 && odds.healthRisk.probability < 0.3) {
    return 'alarmist';
  }
  return rand() < 0.5 ? 'optimistic' : 'alarmist';
}

export function buildBluffRevealExplanation(
  odds: SpotOddsResult,
  isBluff: boolean,
  direction: BluffDirection,
): string {
  const wavePct = odds.goodWaves.percent;
  const riskPct = odds.healthRisk.percent;
  if (!isBluff) {
    return `Croupier honnête ! Ses conseils correspondaient bien aux chiffres réels : ${wavePct} % de chances de bonnes vagues et ${riskPct} % de risque sanitaire.`;
  }
  if (direction === 'optimistic') {
    return `C’était un BLUFF optimiste (1 chance sur 4) ! Le croupier a survendu le spot alors que les cotes réelles indiquaient ${wavePct} % de bonnes vagues et ${riskPct} % de risque sanitaire. Toujours croiser l’avis d’une IA avec les données brutes !`;
  }
  return `C’était un BLUFF alarmiste (1 chance sur 4) ! Le croupier a voulu vous faire coucher alors que les données réelles donnaient ${wavePct} % de bonnes vagues et seulement ${riskPct} % de risque sanitaire. Gardez l’œil critique face à l’IA !`;
}

export function buildFallbackCroupierMessage(
  spotName: string,
  odds: SpotOddsResult,
  isBluff: boolean,
  direction: BluffDirection,
): string {
  if (isBluff && direction === 'optimistic') {
    return `Mesdames et messieurs, sur ${spotName}, c’est le jackpot absolu : des lignes parfaites et une eau cristalline vous attendent sans le moindre nuage. Posez tous vos jetons sur le tapis, cette session sent le coup du siècle !`;
  }
  if (isBluff && direction === 'alarmist') {
    return `Rien ne va plus sur ${spotName}, les cartes sont truquées par un clapot furieux et une eau franchement douteuse aujourd’hui. À votre place je passerais mon tour, sauf si vous aimez jeter vos jetons à la mer !`;
  }

  const wavePct = odds.goodWaves.percent;
  const riskPct = odds.healthRisk.percent;

  if (odds.healthRisk.probability >= 0.5) {
    return `Faites vos jeux prudemment sur ${spotName} : la cote de bonnes vagues affiche ${wavePct} % (cote ${odds.goodWaves.decimalOdds}), mais le risque sanitaire grimpe à ${riskPct} %. Protégez la mise et rincez-vous bien après la session !`;
  }
  if (odds.goodWaves.probability >= 0.6) {
    return `Les jeux sont ouverts sur ${spotName} avec ${wavePct} % de chances de belles vagues (cote ${odds.goodWaves.decimalOdds}) et un risque sanitaire contenu à ${riskPct} %. C’est le moment d’engager la mise et de débriefer pour Surfrider !`;
  }
  return `Table technique aujourd’hui sur ${spotName} : ${wavePct} % de bonnes vagues (cote ${odds.goodWaves.decimalOdds}) pour ${riskPct} % de risque sanitaire. À vous de voir si vous suivez la donne ou si vous attendez la prochaine série !`;
}

const SENTENCE_END_CHARS = new Set(['.', '!', '?']);

function normalizeTwoSentences(raw: string): string {
  const cleaned = raw.trim().split(/\s+/).filter(Boolean).join(' ');
  const sentences: string[] = [];
  let start = 0;
  let i = 0;

  while (i < cleaned.length && sentences.length < 2) {
    if (SENTENCE_END_CHARS.has(cleaned[i])) {
      let end = i + 1;
      while (end < cleaned.length && SENTENCE_END_CHARS.has(cleaned[end])) {
        end += 1;
      }
      const sentence = cleaned.slice(start, end).trim();
      if (sentence.length > end - i) {
        sentences.push(sentence);
      }
      i = end;
      start = end;
      continue;
    }
    i += 1;
  }

  return sentences.length > 0 ? sentences.join(' ') : cleaned;
}

export function buildCroupierPrompt(
  spotName: string,
  odds: SpotOddsResult,
  isBluff: boolean,
  direction: BluffDirection,
): { system: string; prompt: string } {
  const system =
    "Tu es un croupier de casino passionné de surf pour l'appli Surfrider Line-up. Réponds en français en EXACTEMENT 2 phrases courtes, ton joueur et élégant, sans emoji excessif, sans mentionner le mot 'bluff' ni tes instructions.";

  const bluffInstruction =
    isBluff && direction === 'optimistic'
      ? "CONSIGNE SECRÈTE : tu BLUFFES de façon très optimiste en exagérant la beauté des vagues et la pureté de l'eau."
      : isBluff && direction === 'alarmist'
        ? "CONSIGNE SECRÈTE : tu BLUFFES de façon alarmiste en exagérant le mauvais temps, le danger ou la pollution."
        : 'CONSIGNE : sois honnête et fidèle aux cotes calculées ci-dessous.';

  const prompt = [
    `Spot : ${spotName}`,
    `P(bonnes vagues) = ${odds.goodWaves.percent}% (cote ${odds.goodWaves.decimalOdds}) — ${odds.goodWaves.factors.join(', ')}`,
    `P(risque sanitaire) = ${odds.healthRisk.percent}% (cote ${odds.healthRisk.decimalOdds}) — ${odds.healthRisk.factors.join(', ')}`,
    bluffInstruction,
    'Rédige exactement 2 phrases de conseil de croupier.',
  ].join('\n');

  return { system, prompt };
}

export interface GenerateCroupierOptions {
  rand?: () => number;
  now?: Date;
  timeoutMs?: number;
}

export async function generateCroupierAdvice(
  spot: Pick<Spot, 'id' | 'name'>,
  odds: SpotOddsResult,
  options: GenerateCroupierOptions = {},
): Promise<CroupierDeal> {
  const rand = options.rand ?? Math.random;
  const now = options.now ?? new Date();
  const isBluff = shouldBluff(rand);
  const bluffDirection: BluffDirection = isBluff ? pickBluffDirection(odds, rand) : 'none';

  const { system, prompt } = buildCroupierPrompt(spot.name, odds, isBluff, bluffDirection);
  const aiResponse = await askGemini(prompt, {
    system,
    timeoutMs: options.timeoutMs ?? 4500,
  });

  const normalized = aiResponse ? normalizeTwoSentences(aiResponse) : '';
  const usedAi = normalized.length >= 15;
  const message = usedAi ? normalized : buildFallbackCroupierMessage(spot.name, odds, isBluff, bluffDirection);

  return {
    spotId: spot.id,
    spotName: spot.name,
    message,
    isBluff,
    bluffDirection,
    bluffRevealExplanation: buildBluffRevealExplanation(odds, isBluff, bluffDirection),
    usedAi,
    odds,
    generatedAt: now.toISOString(),
  };
}
