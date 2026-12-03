import type { CatalogProduct } from './types';

/**
 * Moteur de profils de la fiche caméléon : des règles sur la nature de l'article choisissent
 * la mise en page (ordre des sections), le ton, les indicateurs et l'action principale.
 * Un nouvel article n'a pas besoin de code : il tombe dans le premier profil dont la règle correspond.
 */

export const PROFILE_IDS = ['express', 'expert', 'thermique', 'milieu'] as const;
export type ProfileId = (typeof PROFILE_IDS)[number];

export type SectionId =
  | 'quick-buy'
  | 'size-guide'
  | 'benefits'
  | 'features'
  | 'specs'
  | 'thickness'
  | 'impact'
  | 'composition'
  | 'reviews'
  | 'ask'
  | 'care';

export type IndicatorId = 'price' | 'rating' | 'levels' | 'weight' | 'climate' | 'guarantee' | 'thickness' | 'spf' | 'formula';

export type Tone = 'simple' | 'expert' | 'pratique' | 'engage';

export interface ProductProfile {
  id: ProfileId;
  name: string;
  tone: Tone;
  /** Titre du paragraphe « à qui s'adresse l'article » */
  audienceTitle: string;
  sections: SectionId[];
  indicators: IndicatorId[];
  primaryAction: { label: string; section: SectionId };
  /** Exemple de question affiché dans le champ « Une question ? » */
  askExample: string;
  /** Titres propres au profil ; les autres sections gardent leur titre par défaut */
  titles: Partial<Record<SectionId, string>>;
}

const DEFAULT_TITLES: Record<SectionId, string> = {
  'quick-buy': 'Modèles et prix',
  'size-guide': 'Guide des tailles',
  benefits: 'Points forts',
  features: 'En détail',
  specs: 'Caractéristiques',
  thickness: 'Épaisseur',
  impact: 'Impact sur le milieu',
  composition: 'Composition',
  reviews: 'Avis',
  ask: 'Une question sur cet article ?',
  care: 'Entretien',
};

export const PROFILES: Record<ProfileId, ProductProfile> = {
  express: {
    id: 'express',
    name: 'Fiche express',
    tone: 'simple',
    audienceTitle: 'Pour qui ?',
    sections: ['quick-buy', 'size-guide', 'benefits', 'reviews', 'ask', 'care'],
    indicators: ['price', 'rating', 'climate'],
    primaryAction: { label: 'Choisir ma taille', section: 'quick-buy' },
    askExample: 'elles passent en machine à 40 degrés ?',
    titles: { 'quick-buy': 'Achat rapide', 'size-guide': 'Quelle taille prendre ?', benefits: 'Ce qu’on aime' },
  },
  expert: {
    id: 'expert',
    name: 'Fiche technique',
    tone: 'expert',
    audienceTitle: 'Conçu pour',
    sections: ['specs', 'size-guide', 'features', 'benefits', 'reviews', 'ask', 'quick-buy', 'care'],
    indicators: ['price', 'weight', 'rating', 'guarantee'],
    primaryAction: { label: 'Comparer les tailles', section: 'size-guide' },
    askExample: 'quelle taille pour 1,78 m ?',
    titles: { specs: 'Fiche technique', 'size-guide': 'Géométrie et comparateur de tailles', features: 'Composants' },
  },
  thermique: {
    id: 'thermique',
    name: 'Fiche selon l’eau du spot',
    tone: 'pratique',
    audienceTitle: 'Pour qui ?',
    sections: ['thickness', 'size-guide', 'features', 'benefits', 'reviews', 'ask', 'quick-buy', 'care'],
    indicators: ['thickness', 'price', 'guarantee'],
    primaryAction: { label: 'Trouver mon épaisseur', section: 'thickness' },
    askExample: 'comment l’entretenir après la session ?',
    titles: { thickness: 'Quelle épaisseur pour votre spot ?', features: 'Bien choisir' },
  },
  milieu: {
    id: 'milieu',
    name: 'Fiche impact milieu',
    tone: 'engage',
    audienceTitle: 'Pourquoi cette crème',
    sections: ['impact', 'composition', 'features', 'benefits', 'reviews', 'ask', 'quick-buy', 'care'],
    indicators: ['formula', 'spf', 'price'],
    primaryAction: { label: 'Voir l’impact sur l’eau', section: 'impact' },
    askExample: 'est-ce que ça abîme les coraux ?',
    titles: { impact: 'Ce qui finit dans l’eau du spot', features: 'Ce qu’il faut savoir', care: 'Conservation' },
  },
};

export function sectionTitle(profile: ProductProfile, section: SectionId): string {
  return profile.titles[section] ?? DEFAULT_TITLES[section];
}

export function priceRange(product: CatalogProduct): { min: number; max: number } | null {
  const prices = product.variants.flatMap((v) => v.sizes.filter((s) => s.available).map((s) => s.price));
  return prices.length > 0 ? { min: Math.min(...prices), max: Math.max(...prices) } : null;
}

const TECHNICAL_PRICE_EUR = 300;
const TECHNICAL_FEATURES = 8;

export function isTechnical(product: CatalogProduct): boolean {
  return (
    (priceRange(product)?.min ?? 0) >= TECHNICAL_PRICE_EUR ||
    product.features.length >= TECHNICAL_FEATURES ||
    product.levels.some((level) => /confirm|expert/i.test(level))
  );
}

interface ProfileRule {
  profile: ProfileId;
  reason: string;
  matches: (product: CatalogProduct) => boolean;
}

/** Évaluées dans l'ordre : la première règle qui correspond l'emporte. */
export const PROFILE_RULES: readonly ProfileRule[] = [
  {
    profile: 'milieu',
    reason: 'Ce produit finit en partie dans l’eau : la fiche commence par son impact sur le milieu.',
    matches: (p) => p.sunscreen !== undefined || /solaire/i.test(p.nature),
  },
  {
    profile: 'thermique',
    reason: 'Le bon modèle dépend de la température de l’eau : la fiche commence par l’épaisseur conseillée.',
    matches: (p) => p.wetsuit !== undefined || /combinaison/i.test(p.nature),
  },
  {
    profile: 'expert',
    reason:
      'Article technique (prix élevé, nombreuses caractéristiques ou niveau confirmé) : la fiche met en avant les mesures et la comparaison des tailles.',
    matches: isTechnical,
  },
];

const FALLBACK_REASON = 'Article simple et peu cher : la fiche va droit à la taille et à l’achat.';

export function selectProfile(product: CatalogProduct): { profile: ProductProfile; reason: string } {
  const rule = PROFILE_RULES.find((r) => r.matches(product));
  return rule
    ? { profile: PROFILES[rule.profile], reason: rule.reason }
    : { profile: PROFILES.express, reason: FALLBACK_REASON };
}
