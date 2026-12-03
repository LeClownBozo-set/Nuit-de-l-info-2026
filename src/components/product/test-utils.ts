import type { CatalogProduct } from './types';

/** Article minimal pour les tests, à compléter par les champs utiles au cas testé. */
export function makeProduct(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: 'article-test',
    origin: 'line-up',
    name: 'Article de test',
    brand: 'Test',
    nature: 'accessoire',
    catchline: '',
    designedFor: '',
    levels: [],
    sports: [],
    benefits: [],
    features: [],
    attributes: [],
    care: [],
    warnings: [],
    variants: [{ id: 'v1', label: 'Modèle', sizes: [{ label: 'U', price: 10, available: true }] }],
    easyRead: [],
    reviews: [],
    ...overrides,
  };
}
