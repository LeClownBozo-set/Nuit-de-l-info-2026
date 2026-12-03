import type { Crowd, Practice, Product, SessionSource, Symptom, WasteType } from '@/lib/types';

export interface StepDefinition {
  id: string;
  shortLabel: string;
  title: string;
  hint: string;
}

export const FORM_STEPS: readonly StepDefinition[] = [
  {
    id: 'session',
    shortLabel: '1. Session',
    title: 'Spot, pratique et durée',
    hint: 'Heure de fin réglée sur maintenant : touchez votre durée en un geste.',
  },
  {
    id: 'crowd',
    shortLabel: '2. Monde',
    title: 'Fréquentation observée',
    hint: 'Estimez rapidement avec les fourchettes ou ajustez avec − / +.',
  },
  {
    id: 'products',
    shortLabel: '3. Produits',
    title: 'Produits utilisés aujourd’hui',
    hint: 'Sélectionnez ce que vous avez appliqué ou utilisé avant d’aller à l’eau.',
  },
  {
    id: 'environment',
    shortLabel: '4. Milieu',
    title: 'Déchets, symptômes et notes',
    hint: 'Dernière étape avant l’envoi et vos jetons Surfrider.',
  },
];

export const QUICK_DURATIONS = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 h' },
  { minutes: 90, label: '1 h 30' },
  { minutes: 120, label: '2 h' },
] as const;

export const PRACTICE_ICONS: Record<Practice, string> = {
  surf: '🏄',
  bodyboard: '🌊',
  kitesurf: '🪁',
  windsurf: '⛵',
  paddle: '🛶',
  nage: '🏊',
  autre: '💧',
};

export const PRODUCT_ICONS: Record<Product, string> = {
  'creme-solaire': '🧴',
  'parfum-deodorant': '💨',
  'creme-hydratante': '💧',
  maquillage: '✨',
  essence: '⛽',
  cigarette: '🚬',
  'engrais-pesticides': '🌱',
  peintures: '🎨',
  autre: '📦',
};

export const WASTE_ICONS: Record<WasteType, string> = {
  plastique: '🥤',
  'filets-cordages': '🪢',
  megots: '🚬',
  'mousse-polystyrene': '🫧',
  'dechet-sanitaire': '🧻',
  hydrocarbures: '🛢️',
  autre: '🗑️',
};

export const SYMPTOM_ICONS: Record<Symptom, string> = {
  otite: '👂',
  gastro: '🤢',
  irritation: '🩹',
  autre: '🩺',
};

export interface CrowdFieldDefinition {
  key: keyof Crowd;
  label: string;
  singular: string;
  icon: string;
}

export const CROWD_FIELDS: readonly CrowdFieldDefinition[] = [
  { key: 'bathers', label: 'Baigneurs', singular: 'baigneur', icon: '🏖️' },
  { key: 'practitioners', label: 'Pratiquants nautiques', singular: 'pratiquant', icon: '🏄' },
  { key: 'fishingBoats', label: 'Bateaux de pêche', singular: 'bateau de pêche', icon: '🎣' },
  { key: 'leisureBoats', label: 'Bateaux de loisir', singular: 'bateau de loisir', icon: '🚤' },
  { key: 'sailBoats', label: 'Bateaux à voile', singular: 'bateau à voile', icon: '⛵' },
];

export interface CrowdRangePreset {
  label: string;
  value: number;
  min: number;
  max: number;
}

export const CROWD_RANGE_PRESETS: readonly CrowdRangePreset[] = [
  { label: '0', value: 0, min: 0, max: 0 },
  { label: '1–5', value: 3, min: 1, max: 5 },
  { label: '5–20', value: 12, min: 6, max: 20 },
  { label: '20+', value: 25, min: 21, max: 1000 },
];

export const SOURCE_LABELS: Record<SessionSource, string> = {
  form: 'Formulaire',
  mcp: 'Assistant MCP',
  import: 'Import démo',
};

export const DEMO_WATERMEN = ['Maïa', 'Lucas', 'Inès', 'Tom'] as const;
