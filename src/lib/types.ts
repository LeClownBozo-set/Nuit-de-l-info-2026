/**
 * Contrat de données partagé par toute l'équipe.
 * Toute modification passe par la personne 1 (lead).
 */

export const PRACTICES = ['surf', 'bodyboard', 'kitesurf', 'windsurf', 'paddle', 'nage', 'autre'] as const;
export type Practice = (typeof PRACTICES)[number];

export const PRODUCTS = [
  'creme-solaire',
  'parfum-deodorant',
  'creme-hydratante',
  'maquillage',
  'essence',
  'cigarette',
  'engrais-pesticides',
  'peintures',
  'autre',
] as const;
export type Product = (typeof PRODUCTS)[number];

export const WASTE_TYPES = [
  'plastique',
  'filets-cordages',
  'megots',
  'mousse-polystyrene',
  'dechet-sanitaire',
  'hydrocarbures',
  'autre',
] as const;
export type WasteType = (typeof WASTE_TYPES)[number];

export const SYMPTOMS = ['otite', 'gastro', 'irritation', 'autre'] as const;
export type Symptom = (typeof SYMPTOMS)[number];

export const SESSION_SOURCES = ['form', 'mcp', 'import'] as const;
export type SessionSource = (typeof SESSION_SOURCES)[number];

/** Nature du fond marin, critère de qualité des vagues cité par le sujet (houle, marée, vent, fond). */
export const SEABEDS = ['sable', 'roche', 'sable-roche'] as const;
export type Seabed = (typeof SEABEDS)[number];

export interface Spot {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
  webcamUrl?: string;
  seabed?: Seabed;
}

export interface Crowd {
  bathers: number;
  practitioners: number;
  fishingBoats: number;
  leisureBoats: number;
  sailBoats: number;
}

export interface WasteObservation {
  type: WasteType;
  count: number;
}

export interface SurfSession {
  id: string;
  spotId: string;
  waterman: string;
  practice: Practice;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  startTime: string;
  /** HH:mm */
  endTime: string;
  durationMin: number;
  crowd: Crowd;
  products: Product[];
  waste: WasteObservation[];
  symptoms: Symptom[];
  notes?: string;
  source: SessionSource;
  /** ISO 8601 */
  createdAt: string;
}

/** Données saisies par l'utilisateur : le serveur ajoute id, source et createdAt. */
export type SurfSessionInput = Omit<SurfSession, 'id' | 'createdAt' | 'source'>;

export interface Tide {
  /** ISO 8601 */
  nextHigh: string;
  /** ISO 8601 */
  nextLow: string;
}

export interface Conditions {
  spotId: string;
  /** ISO 8601, instant de la mesure / prévision */
  at: string;
  waveHeightM: number;
  wavePeriodS: number;
  waveDirDeg: number;
  windKmh: number;
  windDirDeg: number;
  seaTempC?: number;
  tide?: Tide;
  /** Cumul de pluie sur les dernières 24 h, en mm. null = donnée manquante. */
  rainMm24h: number | null;
  /** 'live' = API Open-Meteo, 'mock' = données de démo. */
  origin: 'live' | 'mock';
}

export interface CountItem<T extends string> {
  key: T;
  count: number;
}

export interface Provenance {
  sessionIds: string[];
  /** Règle de calcul en clair, affichée à l'utilisateur. */
  rule: string;
  /** ISO 8601 */
  computedAt: string;
}

export interface SpotStats {
  spotId: string;
  sessionsCount: number;
  /** ISO 8601, null si aucune fiche */
  lastReportAt: string | null;
  /** 0-100, null si données insuffisantes */
  waterQualityScore: number | null;
  avgCrowd: Crowd;
  topProducts: CountItem<Product>[];
  topWaste: CountItem<WasteType>[];
  provenance: Provenance;
}

export const ANOMALY_KINDS = ['duplicate', 'missing-weather', 'inconsistent'] as const;
export type AnomalyKind = (typeof ANOMALY_KINDS)[number];

/** Décision d'un utilisateur face à une anomalie (défi Data Detective). */
export interface AuditDecision {
  id: string;
  spotId: string;
  anomaly: AnomalyKind;
  /** Sessions concernées */
  sessionIds: string[];
  choice: 'accept' | 'keep-to-verify';
  reason: string;
  /** ISO 8601 */
  at: string;
}

export type AuditDecisionInput = Omit<AuditDecision, 'id' | 'at'>;

export interface SessionFilter {
  spotId?: string;
  city?: string;
  waterman?: string;
  practice?: Practice;
  /** YYYY-MM-DD inclus */
  from?: string;
  /** YYYY-MM-DD inclus */
  to?: string;
}

export type ExportFormat = 'csv' | 'json';
