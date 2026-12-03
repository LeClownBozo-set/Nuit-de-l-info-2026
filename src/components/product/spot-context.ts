import { getConditions, getSpot, listSessions } from '@/lib/data';
import type { Spot } from '@/lib/types';
import { adviseThickness, productShare, type ProductShare, type ThicknessAdvice } from './insights';
import type { CatalogProduct } from './types';

export interface SpotContext {
  spot: Spot;
  /** Combinaison : épaisseur conseillée selon l'eau du spot */
  thickness: ThicknessAdvice | null;
  /** Crème solaire : part des fiches du spot qui en déclarent une */
  sunscreenShare: ProductShare | null;
}

/** Valeur de ?spot= dans l'URL ; un paramètre répété ou vide est ignoré. */
export function spotParam(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

export function withSpot(path: string, spotId: string | undefined): string {
  return spotId ? `${path}?spot=${encodeURIComponent(spotId)}` : path;
}

/** Ne charge que ce dont l'article a besoin : conditions pour une combinaison, fiches pour une crème solaire. */
export async function loadSpotContext(product: CatalogProduct, spotId: string | undefined): Promise<SpotContext | null> {
  const spot = spotId ? await getSpot(spotId) : undefined;
  if (!spot) return null;

  const [conditions, sessions] = await Promise.all([
    product.wetsuit ? getConditions(spot.id) : undefined,
    product.sunscreen ? listSessions({ spotId: spot.id }) : undefined,
  ]);
  const seaTempC = conditions?.seaTempC;
  return {
    spot,
    thickness: product.wetsuit && seaTempC !== undefined ? adviseThickness(product.wetsuit, seaTempC) : null,
    sunscreenShare: sessions ? productShare(sessions, 'creme-solaire') : null,
  };
}
