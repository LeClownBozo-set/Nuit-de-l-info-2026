import type { ThicknessAdvice } from './insights';
import { priceRange, type IndicatorId, type ProductProfile } from './profiles';
import type { CatalogProduct } from './types';

export interface Indicator {
  id: IndicatorId;
  label: string;
  value: string;
}

export interface IndicatorContext {
  thickness?: ThicknessAdvice | null;
}

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const decimal = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

export function formatPrice(amount: number): string {
  return euros.format(amount);
}

export function priceLabel(product: CatalogProduct): string {
  const range = priceRange(product);
  if (!range) return 'Indisponible';
  return range.min === range.max ? formatPrice(range.min) : `dès ${formatPrice(range.min)}`;
}

function thickness(product: CatalogProduct, context: IndicatorContext): string | null {
  const advised = context.thickness?.thickness;
  if (advised) return `${advised.label} mm conseillée`;
  const labels = product.wetsuit?.thicknesses.map((t) => t.label);
  return labels?.length ? `${labels.join(' · ')} mm` : null;
}

type Builder = (product: CatalogProduct, context: IndicatorContext) => Omit<Indicator, 'id'> | null;

const BUILDERS: Record<IndicatorId, Builder> = {
  price: (p) => ({ label: 'Prix', value: priceLabel(p) }),
  rating: (p) =>
    p.rating
      ? {
          label: 'Note',
          value: `${decimal(p.rating.average)}/5 · ${p.rating.count.toLocaleString('fr-FR')} avis`,
        }
      : null,
  levels: (p) => (p.levels.length > 0 ? { label: 'Niveau', value: p.levels.join(', ') } : null),
  weight: (p) => (p.weight ? { label: 'Poids', value: p.weight.replace('.', ',') } : null),
  climate: (p) =>
    p.climateKgCO2e === undefined ? null : { label: 'Impact carbone', value: `${decimal(p.climateKgCO2e)} kg CO₂e` },
  guarantee: (p) => (p.guarantee ? { label: 'Garantie', value: p.guarantee.split('. ')[0] } : null),
  thickness: (p, context) => {
    const value = thickness(p, context);
    return value ? { label: 'Épaisseur', value } : null;
  },
  spf: (p) => (p.sunscreen ? { label: 'Protection', value: `SPF ${p.sunscreen.spf}` } : null),
  formula: (p) =>
    p.sunscreen?.without.length ? { label: 'Formule', value: `Sans ${p.sunscreen.without.join(' ni ')}` } : null,
};

/** Indicateurs du bandeau de la fiche, dans l'ordre du profil ; ceux sans donnée sont omis. */
export function buildIndicators(
  product: CatalogProduct,
  profile: ProductProfile,
  context: IndicatorContext = {},
): Indicator[] {
  return profile.indicators.flatMap((id) => {
    const built = BUILDERS[id](product, context);
    return built ? [{ id, ...built }] : [];
  });
}
