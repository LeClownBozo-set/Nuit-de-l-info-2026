import type { Practice, Product, Symptom, WasteType } from './types';

/** Libellés français affichés dans l'interface. */
export const PRACTICE_LABELS: Record<Practice, string> = {
  surf: 'Surf',
  bodyboard: 'Bodyboard',
  kitesurf: 'Kitesurf',
  windsurf: 'Windsurf',
  paddle: 'Paddle',
  nage: 'Nage',
  autre: 'Autre',
};

export const PRODUCT_LABELS: Record<Product, string> = {
  'creme-solaire': 'Crème solaire',
  'parfum-deodorant': 'Parfum / déodorant',
  'creme-hydratante': 'Crème hydratante',
  maquillage: 'Maquillage',
  essence: 'Essence',
  cigarette: 'Cigarette',
  'engrais-pesticides': 'Engrais / pesticides',
  peintures: 'Peintures',
  autre: 'Autre',
};

export const WASTE_LABELS: Record<WasteType, string> = {
  plastique: 'Plastique',
  'filets-cordages': 'Filets / cordages',
  megots: 'Mégots',
  'mousse-polystyrene': 'Mousse / polystyrène',
  'dechet-sanitaire': 'Déchet sanitaire',
  hydrocarbures: 'Hydrocarbures',
  autre: 'Autre',
};

export const SYMPTOM_LABELS: Record<Symptom, string> = {
  otite: 'Otite',
  gastro: 'Gastro-entérite',
  irritation: 'Irritation cutanée',
  autre: 'Autre',
};
