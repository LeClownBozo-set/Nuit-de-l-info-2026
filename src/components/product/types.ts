/** Modèle d'un article du catalogue Équipement, commun aux fiches Decathlon et aux fiches rédigées par l'équipe. */

export interface LabelledText {
  label: string;
  text: string;
}

export interface ProductSize {
  label: string;
  price: number;
  available: boolean;
}

export interface ProductVariant {
  id: string;
  label: string;
  color?: { label: string; hex: string };
  image?: string;
  sizes: ProductSize[];
}

export interface SizeChart {
  columns: string[];
  rows: string[][];
}

export const READER_LEVELS = ['debutant', 'confirme'] as const;
export type ReaderLevel = (typeof READER_LEVELS)[number];

/** Avis d'exemple rédigés par l'équipe pour la démo (les JSON Decathlon ne donnent que la note et le nombre d'avis). */
export interface ProductReview {
  author: string;
  level: ReaderLevel;
  usage: string;
  rating: number;
  text: string;
}

export interface WetsuitThickness {
  /** Épaisseur torse/membres en mm, ex. « 4/3 » */
  label: string;
  minSeaTempC: number;
  maxSeaTempC: number;
  /** Identifiant de la variante correspondante */
  variantId: string;
}

export interface WetsuitSpec {
  material: string;
  thicknesses: WetsuitThickness[];
}

export interface SunscreenSpec {
  spf: number;
  filters: string[];
  /** Filtres chimiques absents de la formule */
  without: string[];
  waterImpact: string[];
}

export interface CatalogProduct {
  id: string;
  /** 'decathlon' : données officielles du défi ; 'line-up' : fiche d'exemple rédigée par l'équipe */
  origin: 'decathlon' | 'line-up';
  sourceUrl?: string;
  name: string;
  brand: string;
  nature: string;
  catchline: string;
  designedFor: string;
  levels: string[];
  sports: string[];
  rating?: { average: number; count: number };
  weight?: string;
  guarantee?: string;
  climateKgCO2e?: number;
  composition?: string;
  benefits: LabelledText[];
  features: LabelledText[];
  attributes: LabelledText[];
  care: string[];
  warnings: string[];
  variants: ProductVariant[];
  sizeChart?: SizeChart;
  /** Version en lecture simplifiée (FALC) : phrases courtes, un mot difficile au plus par phrase */
  easyRead: string[];
  reviews: ProductReview[];
  wetsuit?: WetsuitSpec;
  sunscreen?: SunscreenSpec;
}
