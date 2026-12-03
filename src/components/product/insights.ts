import type { Product, SurfSession } from '@/lib/types';
import type { WetsuitSpec, WetsuitThickness } from './types';

/** Liens entre la fiche produit et les données du spot (conditions et fiches post-session). */

export interface ThicknessAdvice {
  seaTempC: number;
  /** null : l'eau est trop chaude pour une combinaison intégrale */
  thickness: WetsuitThickness | null;
  message: string;
}

const formatTemp = (celsius: number) =>
  `${celsius.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} °C`;

export function adviseThickness(spec: WetsuitSpec, seaTempC: number): ThicknessAdvice {
  const sorted = [...spec.thicknesses].sort((a, b) => a.minSeaTempC - b.minSeaTempC);
  const water = `Eau à ${formatTemp(seaTempC)}`;
  const coldest = sorted[0];
  const warmest = sorted.at(-1);
  if (!coldest || !warmest) return { seaTempC, thickness: null, message: `${water}.` };

  if (seaTempC < coldest.minSeaTempC) {
    return {
      seaTempC,
      thickness: coldest,
      message: `${water} : prenez la ${coldest.label} et ajoutez chaussons, gants et cagoule.`,
    };
  }
  if (seaTempC >= warmest.maxSeaTempC) {
    return { seaTempC, thickness: null, message: `${water} : une combinaison courte ou un lycra suffit.` };
  }
  const match = sorted.find((t) => seaTempC >= t.minSeaTempC && seaTempC < t.maxSeaTempC) ?? coldest;
  return { seaTempC, thickness: match, message: `${water} : la ${match.label} est la plus adaptée.` };
}

export interface ProductShare {
  count: number;
  total: number;
  percent: number;
}

/** Part des fiches post-session du spot qui déclarent ce produit. */
export function productShare(sessions: SurfSession[], product: Product): ProductShare | null {
  if (sessions.length === 0) return null;
  const count = sessions.filter((s) => s.products.includes(product)).length;
  return { count, total: sessions.length, percent: Math.round((count / sessions.length) * 100) };
}
