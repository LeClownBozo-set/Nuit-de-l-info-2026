import type { Conditions, Product, Symptom, SurfSession } from '../types';

/**
 * Score de qualité de l'eau d'un spot (périmètre personne 4).
 * Fonctions pures : mêmes entrées, même résultat, aucune lecture d'horloge implicite.
 */

export const MIN_SESSIONS_FOR_SCORE = 3;
/** Seules les fiches de cette fenêtre comptent dans le score. */
export const SCORE_WINDOW_DAYS = 30;
/** Les déchets ne comptent que sur cette fenêtre plus courte. */
export const WASTE_WINDOW_DAYS = 14;
/** Pluie supposée quand la donnée météo manque (stratégie de repli prudente). */
export const RAIN_FALLBACK_MM = 5;

const DAY_MS = 86_400_000;

export const SYMPTOM_SEVERITY: Record<Symptom, number> = { gastro: 25, otite: 15, irritation: 10, autre: 5 };

/** Produits susceptibles de polluer l'eau, avec leur poids. */
export const CHEMICAL_WEIGHT: Partial<Record<Product, number>> = {
  essence: 3,
  'engrais-pesticides': 3,
  peintures: 3,
  'creme-solaire': 1,
  cigarette: 1,
};

/** Points retirés par déchet pondéré et par unité moyenne de produit chimique par fiche. */
export const POINTS_PER_WASTE = 1;
export const POINTS_PER_CHEMICAL = 2;

export const PENALTY_CAPS = { waste: 30, symptoms: 25, rain: 20, chemicals: 10, crowd: 10 } as const;
export type PenaltyKey = keyof typeof PENALTY_CAPS;

export const WATER_QUALITY_RULE = [
  `On part de 100 points et on ne garde que les fiches des ${SCORE_WINDOW_DAYS} derniers jours.`,
  'Les fiches en double et les relevés incohérents sont détectés et exclus avant le calcul.',
  'Poids de récence : fiche de 7 jours ou moins ×1, de 8 à 14 jours ×0,5, de 15 à 30 jours ×0,25.',
  `Déchets (fiches de ${WASTE_WINDOW_DAYS} jours ou moins) : −${POINTS_PER_WASTE} point par déchet pondéré, au plus −${PENALTY_CAPS.waste}.`,
  `Symptômes : on retient le plus lourd (gastro 25, otite 15, irritation 10, autre 5) × poids de la fiche, au plus −${PENALTY_CAPS.symptoms}.`,
  `Pluie sur 24 h (ruissellement) : −1 point par mm, au plus −${PENALTY_CAPS.rain}. Donnée absente : on suppose ${RAIN_FALLBACK_MM} mm.`,
  `Produits chimiques déclarés (essence, pesticides, peintures ×3 ; crème solaire, cigarette ×1) : −${POINTS_PER_CHEMICAL} points par unité moyenne par fiche, au plus −${PENALTY_CAPS.chemicals}.`,
  `Fréquentation : −1 point par tranche de 10 personnes à l'eau et par bateau en moyenne, au plus −${PENALTY_CAPS.crowd}.`,
  `Moins de ${MIN_SESSIONS_FOR_SCORE} fiches dans la fenêtre : données insuffisantes, pas de score.`,
].join('\n');

export interface Penalty {
  key: PenaltyKey;
  label: string;
  points: number;
}

export interface WaterQualityResult {
  /** null = données insuffisantes */
  score: number | null;
  penalties: Penalty[];
  /** Fiches retenues dans la fenêtre, de la plus récente à la plus ancienne. */
  usedSessions: SurfSession[];
  /** Pluie réellement utilisée dans le calcul, en mm. */
  rainUsedMm: number;
  /** Origine de la pluie utilisée : mesurée, repli prudent, ou absente comptée 0 (calcul naïf). */
  rainMode: RainMode;
}

const round1 = (n: number): number => Math.round(n * 10) / 10;
const capped = (value: number, cap: number): number => round1(Math.min(cap, Math.max(0, value)));

/** Âge d'une fiche en jours entiers, à partir de sa date de session. */
export function sessionAgeDays(session: SurfSession, now: Date): number {
  const sessionDay = Date.parse(`${session.date}T00:00:00Z`);
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.floor((today - sessionDay) / DAY_MS);
}

/** Poids de récence : 0 hors fenêtre (ou date future). */
export function recencyWeight(ageDays: number): number {
  if (ageDays < 0 || ageDays > SCORE_WINDOW_DAYS) return 0;
  if (ageDays <= 7) return 1;
  if (ageDays <= WASTE_WINDOW_DAYS) return 0.5;
  return 0.25;
}

interface Weighted {
  session: SurfSession;
  age: number;
  weight: number;
}

function wastePenalty(items: Weighted[]): number {
  const weighted = items
    .filter((i) => i.age <= WASTE_WINDOW_DAYS)
    .reduce((sum, i) => sum + i.weight * i.session.waste.reduce((w, o) => w + o.count, 0), 0);
  return capped(weighted * POINTS_PER_WASTE, PENALTY_CAPS.waste);
}

function symptomPenalty(items: Weighted[]): number {
  const worst = items.reduce(
    (max, i) => Math.max(max, ...i.session.symptoms.map((s) => SYMPTOM_SEVERITY[s] * i.weight)),
    0,
  );
  return capped(worst, PENALTY_CAPS.symptoms);
}

function weightedAverage(items: Weighted[], value: (s: SurfSession) => number): number {
  const totalWeight = items.reduce((sum, i) => sum + i.weight, 0);
  return items.reduce((sum, i) => sum + i.weight * value(i.session), 0) / totalWeight;
}

function chemicalPenalty(items: Weighted[]): number {
  const density = weightedAverage(items, (s) => s.products.reduce((sum, p) => sum + (CHEMICAL_WEIGHT[p] ?? 0), 0));
  return capped(density * POINTS_PER_CHEMICAL, PENALTY_CAPS.chemicals);
}

function crowdPenalty(items: Weighted[]): number {
  const load = weightedAverage(
    items,
    ({ crowd }) => (crowd.bathers + crowd.practitioners) / 10 + crowd.fishingBoats + crowd.leisureBoats + crowd.sailBoats,
  );
  return capped(load, PENALTY_CAPS.crowd);
}

export type RainMode = 'measured' | 'fallback' | 'missing-as-zero';

/**
 * Pluie retenue pour le calcul. Donnée absente : repli prudent (RAIN_FALLBACK_MM),
 * ou 0 mm si l'on simule un calcul naïf qui ignore le trou de données.
 */
export function resolveRain(conditions: Conditions | null, missingAsZero = false): { mm: number; mode: RainMode } {
  const rain = conditions?.rainMm24h;
  if (rain !== null && rain !== undefined) return { mm: rain, mode: 'measured' };
  return missingAsZero ? { mm: 0, mode: 'missing-as-zero' } : { mm: RAIN_FALLBACK_MM, mode: 'fallback' };
}

const RAIN_LABELS: Record<RainMode, string> = {
  measured: 'Pluie 24 h',
  fallback: 'Pluie 24 h (valeur de repli)',
  'missing-as-zero': 'Pluie 24 h (absente, comptée 0 mm)',
};

export interface WaterQualityOptions {
  /** Simulation d'un calcul naïf : une pluie absente compte pour 0 mm. */
  missingRainAsZero?: boolean;
}

/** Calcule le score détaillé : chaque pénalité est exposée pour le panneau « Vérifier ce chiffre ». */
export function computeWaterQuality(
  sessions: SurfSession[],
  conditions: Conditions | null,
  now: Date,
  options: WaterQualityOptions = {},
): WaterQualityResult {
  const items = sessions
    .map((session) => {
      const age = sessionAgeDays(session, now);
      return { session, age, weight: recencyWeight(age) };
    })
    .filter((i) => i.weight > 0)
    .sort((a, b) => b.session.createdAt.localeCompare(a.session.createdAt));
  const usedSessions = items.map((i) => i.session);
  const rain = resolveRain(conditions, options.missingRainAsZero);
  const base = { usedSessions, rainUsedMm: rain.mm, rainMode: rain.mode };
  if (items.length < MIN_SESSIONS_FOR_SCORE) return { ...base, score: null, penalties: [] };

  const penalties: Penalty[] = [
    { key: 'waste', label: 'Déchets signalés (14 j)', points: wastePenalty(items) },
    { key: 'symptoms', label: 'Symptôme le plus lourd', points: symptomPenalty(items) },
    { key: 'rain', label: RAIN_LABELS[rain.mode], points: capped(rain.mm, PENALTY_CAPS.rain) },
    { key: 'chemicals', label: 'Produits chimiques déclarés', points: chemicalPenalty(items) },
    { key: 'crowd', label: 'Fréquentation', points: crowdPenalty(items) },
  ];
  const total = penalties.reduce((sum, p) => sum + p.points, 0);
  return { ...base, score: Math.max(0, Math.min(100, Math.round(100 - total))), penalties };
}
