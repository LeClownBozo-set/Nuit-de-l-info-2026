import type { CatalogProduct, LabelledText, ProductReview, ProductVariant, SizeChart } from './types';

/**
 * Champs conservés des JSON fournis pour le défi Decathlon.
 * Les fichiers d'origine (≈ 380 Ko) ont été réduits à ces champs (≈ 19 Ko) : le reste n'est pas affiché.
 */
export interface DecathlonRaw {
  supermodelId: string;
  webLabel: string;
  brandLabel: string;
  natureLabel: string;
  url: string;
  catchline: string;
  designedFor: string;
  reviews: { notation: number; count: number };
  climateImpactKgCO2e?: { total: string };
  guarantee: string;
  communicationWeight: string;
  maintenanceAdv: string;
  usageRestriction?: string;
  storageAdv?: string;
  functionalities: { functionalityTitle: string; functionalityValue: string }[];
  productBenefits: { productBenefitLabel: string; productBenefitValue: string }[];
  structurationValues: { structurationTypeLabel: string; structurationValueLabel: string }[];
  sports: { sportLabel: string }[];
  models: DecathlonModel[];
}

interface DecathlonModel {
  modelId: string;
  webLabel: string;
  colors: { colorLabel: string; colorHexa: string }[];
  composition: string;
  image?: string;
  skus: { size: string; price: number; availability: boolean }[];
}

/** Ce que les JSON Decathlon ne fournissent pas et qu'on ajoute à la main. */
export interface DecathlonExtras {
  id: string;
  easyRead: string[];
  reviews: ProductReview[];
  sizeChart?: SizeChart;
}

const LEVEL_TYPE = 'niveau de pratique';
const NOT_APPLICABLE = /^non concern/i;

function cleanLine(line: string): string {
  const out: string[] = [];
  let pendingSpace = false;

  for (const ch of line) {
    if (ch.trim() === '') {
      pendingSpace = out.length > 0;
    } else if (ch === ',') {
      pendingSpace = false;
      out.push(',');
    } else {
      if (pendingSpace) {
        out.push(' ');
        pendingSpace = false;
      }
      out.push(ch);
    }
  }

  return out.join('');
}

export function cleanText(text: string): string {
  return text.split('\n').map(cleanLine).filter(Boolean).join('\n');
}

function lines(text: string | undefined): string[] {
  return text ? cleanText(text).split('\n') : [];
}

function capitalize(text: string): string {
  const trimmed = text.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** « 2\nGarantie à vie pour le cadre… » → « 2 ans. Garantie à vie pour le cadre… » */
export function formatGuarantee(raw: string): string {
  const [first = '', ...details] = lines(raw);
  const years = Number(first);
  const head = Number.isInteger(years) ? `${years} ${years > 1 ? 'ans' : 'an'}` : first;
  return [head, ...details].join('. ');
}

function parseClimate(raw: DecathlonRaw['climateImpactKgCO2e']): number | undefined {
  const value = Number(raw?.total);
  return raw && Number.isFinite(value) ? Math.round(value * 100) / 100 : undefined;
}

/** Caractéristiques techniques regroupées par type, sans les valeurs « non concerné ». */
export function groupAttributes(values: DecathlonRaw['structurationValues']): LabelledText[] {
  const grouped = new Map<string, string[]>();
  for (const { structurationTypeLabel: type, structurationValueLabel: value } of values) {
    if (type === LEVEL_TYPE || NOT_APPLICABLE.test(value)) continue;
    grouped.set(type, [...(grouped.get(type) ?? []), value.trim()]);
  }
  return [...grouped].map(([type, list]) => ({ label: capitalize(type), text: list.join(', ') }));
}

function toVariant(model: DecathlonModel): ProductVariant {
  const [color] = model.colors;
  return {
    id: model.modelId,
    label: cleanText(model.webLabel),
    color: color ? { label: color.colorLabel, hex: color.colorHexa } : undefined,
    image: model.image,
    sizes: model.skus.map((sku) => ({ label: sku.size, price: sku.price, available: sku.availability })),
  };
}

export function fromDecathlon(raw: DecathlonRaw, extras: DecathlonExtras): CatalogProduct {
  return {
    id: extras.id,
    origin: 'decathlon',
    sourceUrl: `https://www.decathlon.fr/${raw.url}`,
    name: raw.webLabel,
    brand: raw.brandLabel,
    nature: raw.natureLabel,
    catchline: cleanText(raw.catchline),
    designedFor: cleanText(raw.designedFor),
    levels: raw.structurationValues
      .filter((v) => v.structurationTypeLabel === LEVEL_TYPE)
      .map((v) => v.structurationValueLabel),
    sports: raw.sports.map((s) => s.sportLabel),
    rating: { average: raw.reviews.notation, count: raw.reviews.count },
    weight: raw.communicationWeight,
    guarantee: formatGuarantee(raw.guarantee),
    climateKgCO2e: parseClimate(raw.climateImpactKgCO2e),
    composition: raw.models[0]?.composition,
    benefits: raw.productBenefits.map((b) => ({
      label: capitalize(b.productBenefitLabel),
      text: cleanText(b.productBenefitValue),
    })),
    features: raw.functionalities.map((f) => ({ label: f.functionalityTitle, text: cleanText(f.functionalityValue) })),
    attributes: groupAttributes(raw.structurationValues),
    care: [...lines(raw.maintenanceAdv), ...lines(raw.storageAdv)],
    warnings: lines(raw.usageRestriction),
    variants: raw.models.map(toVariant),
    sizeChart: extras.sizeChart,
    easyRead: extras.easyRead,
    reviews: extras.reviews,
  };
}

/**
 * Image redimensionnée par le CDN Decathlon, en AVIF ou WebP selon le navigateur.
 * Mesuré sur la photo du vélo : 1,68 Mo à l'origine, 10 Ko en 600 px.
 */
export function resizedImage(url: string, px: number): string {
  return `${url}?format=auto&quality=60&f=${px}x${px}`;
}
