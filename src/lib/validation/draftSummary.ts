import { PRACTICE_LABELS, PRODUCT_LABELS, SYMPTOM_LABELS, WASTE_LABELS } from '../labels';
import type { Spot, SurfSessionInput } from '../types';
import { formatDuration } from './exposure';

export interface DraftSummaryRow {
  label: string;
  value: string;
  /** Étape de la fiche (0 à 3) où se remplit cette ligne. */
  step: number;
  /** Faux tant que l'étape n'a pas été atteinte : la valeur affichée n'est qu'un défaut. */
  reached: boolean;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count > 1 ? many : one}`;
}

function crowdValue(crowd: SurfSessionInput['crowd']): string {
  const people = crowd.bathers + crowd.practitioners;
  const boats = crowd.fishingBoats + crowd.leisureBoats + crowd.sailBoats;
  if (people === 0 && boats === 0) return 'Personne';
  return `${plural(people, 'personne', 'personnes')}, ${plural(boats, 'bateau', 'bateaux')}`;
}

function listOrNone(items: string[]): string {
  return items.length > 0 ? items.join(', ') : 'Aucun';
}

/** La fiche en cours, ligne par ligne, telle qu'elle partira chez Surfrider. */
export function summarizeDraft(
  draft: SurfSessionInput & { step: number },
  spots: readonly Spot[],
): DraftSummaryRow[] {
  const spot = spots.find((s) => s.id === draft.spotId);
  const rows: Omit<DraftSummaryRow, 'reached'>[] = [
    { label: 'Spot', value: spot ? `${spot.name}, ${spot.city}` : 'À choisir', step: 0 },
    { label: 'Pratique', value: PRACTICE_LABELS[draft.practice], step: 0 },
    {
      label: 'Dans l’eau',
      value: `${draft.startTime} à ${draft.endTime} (${formatDuration(draft.durationMin)})`,
      step: 0,
    },
    { label: 'Monde à l’eau', value: crowdValue(draft.crowd), step: 1 },
    { label: 'Produits', value: listOrNone(draft.products.map((p) => PRODUCT_LABELS[p])), step: 2 },
    { label: 'Déchets', value: listOrNone(draft.waste.map((w) => `${WASTE_LABELS[w.type]} ×${w.count}`)), step: 3 },
    { label: 'Symptômes', value: listOrNone(draft.symptoms.map((s) => SYMPTOM_LABELS[s])), step: 3 },
  ];
  return rows.map((row) => ({ ...row, reached: draft.step >= row.step }));
}
