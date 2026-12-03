import type { CatalogProduct } from '@/components/product/types';
import { CHAUSSETTES, VELO_GRAVEL } from './decathlon';
import { COMBINAISON, CREME_SOLAIRE } from './surfrider';

export const PRODUCTS: CatalogProduct[] = [CHAUSSETTES, VELO_GRAVEL, COMBINAISON, CREME_SOLAIRE];

export function getProduct(id: string): CatalogProduct | undefined {
  return PRODUCTS.find((product) => product.id === id);
}
