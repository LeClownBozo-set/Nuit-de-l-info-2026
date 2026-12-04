import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks';
import type { SurfSessionInput } from '../types';
import { summarizeDraft } from './draftSummary';

const draft: SurfSessionInput & { step: number } = {
  spotId: 'hossegor-la-graviere',
  waterman: 'Maïa',
  practice: 'surf',
  date: '2026-12-03',
  startTime: '10:00',
  endTime: '11:30',
  durationMin: 90,
  crowd: { bathers: 0, practitioners: 0, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
  products: [],
  waste: [],
  symptoms: [],
  step: 0,
};

const valueOf = (rows: ReturnType<typeof summarizeDraft>, label: string) => rows.find((r) => r.label === label)?.value;

describe('résumé de la fiche en cours', () => {
  it('décrit le spot, la pratique et le créneau dès la première étape', () => {
    const rows = summarizeDraft(draft, MOCK_SPOTS);
    expect(valueOf(rows, 'Spot')).toBe('La Gravière, Hossegor');
    expect(valueOf(rows, 'Pratique')).toBe('Surf');
    expect(valueOf(rows, 'Dans l’eau')).toBe('10:00 à 11:30 (1 h 30)');
  });

  it('marque comme non atteintes les lignes des étapes suivantes', () => {
    const rows = summarizeDraft(draft, MOCK_SPOTS);
    expect(rows.filter((r) => r.reached).map((r) => r.label)).toEqual(['Spot', 'Pratique', 'Dans l’eau']);
    expect(summarizeDraft({ ...draft, step: 3 }, MOCK_SPOTS).every((r) => r.reached)).toBe(true);
  });

  it('compte le monde à l’eau et liste produits, déchets et symptômes', () => {
    const rows = summarizeDraft(
      {
        ...draft,
        crowd: { bathers: 1, practitioners: 11, fishingBoats: 1, leisureBoats: 0, sailBoats: 2 },
        products: ['creme-solaire', 'cigarette'],
        waste: [{ type: 'plastique', count: 3 }],
        symptoms: ['otite'],
      },
      MOCK_SPOTS,
    );
    expect(valueOf(rows, 'Monde à l’eau')).toBe('12 personnes, 3 bateaux');
    expect(valueOf(rows, 'Produits')).toBe('Crème solaire, Cigarette');
    expect(valueOf(rows, 'Déchets')).toBe('Plastique ×3');
    expect(valueOf(rows, 'Symptômes')).toBe('Otite');
  });

  it('dit « Personne », « Aucun » et « À choisir » quand rien n’est renseigné', () => {
    const rows = summarizeDraft({ ...draft, spotId: 'inconnu', crowd: { ...draft.crowd, bathers: 1 } }, MOCK_SPOTS);
    expect(valueOf(rows, 'Spot')).toBe('À choisir');
    expect(valueOf(rows, 'Monde à l’eau')).toBe('1 personne, 0 bateau');
    expect(valueOf(summarizeDraft(draft, MOCK_SPOTS), 'Monde à l’eau')).toBe('Personne');
    expect(valueOf(summarizeDraft(draft, MOCK_SPOTS), 'Produits')).toBe('Aucun');
  });
});
