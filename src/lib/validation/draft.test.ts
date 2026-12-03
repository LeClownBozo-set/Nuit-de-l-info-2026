import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import {
  clampCrowdValue,
  clearDraft,
  createInitialDraft,
  draftToInput,
  enqueuePendingSession,
  readDraft,
  readPendingQueue,
  readPrefs,
  removePendingSession,
  resolveInitialSpotId,
  toggleArrayItem,
  updateWasteCount,
  writeDraft,
  writePrefs,
  type StorageLike,
} from './draft';
import { CROWD_LIMITS, MAX_WASTE_COUNT, parseSessionInput } from './session';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('préférences et sélection du spot initial', () => {
  it('privilégie le paramètre ?spot=, puis le dernier spot mémorisé, puis le premier spot', () => {
    expect(
      resolveInitialSpotId(MOCK_SPOTS, 'lacanau-nord', 'hossegor-la-graviere'),
    ).toBe('lacanau-nord');
    expect(
      resolveInitialSpotId(MOCK_SPOTS, 'spot-inconnu', 'hossegor-la-graviere'),
    ).toBe('hossegor-la-graviere');
    expect(resolveInitialSpotId(MOCK_SPOTS, undefined, 'inconnu')).toBe(MOCK_SPOTS[0].id);
  });

  it('lit et écrit les préférences dans le stockage local', () => {
    const storage = createMemoryStorage();
    expect(readPrefs(storage)).toEqual({ waterman: '', lastSpotId: '' });

    writePrefs({ waterman: '  Maïa  ', lastSpotId: ' hossegor-la-graviere ' }, storage);
    expect(readPrefs(storage)).toEqual({
      waterman: 'Maïa',
      lastSpotId: 'hossegor-la-graviere',
    });
  });
});

describe('brouillon et file d’attente hors-ligne', () => {
  it('crée un brouillon initial valide, le sauvegarde puis le supprime', () => {
    const storage = createMemoryStorage();
    const now = new Date(2026, 11, 3, 15, 30);
    const draft = createInitialDraft({
      spots: MOCK_SPOTS,
      querySpotId: 'hossegor-la-graviere',
      prefs: { waterman: 'Maïa', lastSpotId: 'biarritz-cote-des-basques' },
      now,
      defaultDurationMin: 90,
    });

    expect(draft.spotId).toBe('hossegor-la-graviere');
    expect(draft.startTime).toBe('14:00');
    expect(draft.endTime).toBe('15:30');
    expect(draft.durationMin).toBe(90);

    const input = draftToInput(draft);
    expect(parseSessionInput(input).success).toBe(true);

    writeDraft({ ...draft, step: 2, notes: 'Eau limpide' }, storage);
    const restored = readDraft(storage);
    expect(restored?.step).toBe(2);
    expect(restored?.notes).toBe('Eau limpide');

    clearDraft(storage);
    expect(readDraft(storage)).toBeNull();
  });

  it('gère la file d’attente hors-ligne (ajout, lecture filtrée, suppression)', () => {
    const storage = createMemoryStorage();
    const draft = createInitialDraft({
      spots: MOCK_SPOTS,
      prefs: { waterman: 'Lucas', lastSpotId: 'biarritz-cote-des-basques' },
      now: new Date(2026, 11, 3, 12, 0),
    });
    const payload = draftToInput(draft);

    const entry = enqueuePendingSession(payload, storage, new Date('2026-12-03T12:05:00Z'));
    expect(readPendingQueue(storage)).toHaveLength(1);
    expect(readPendingQueue(storage)[0]?.localId).toBe(entry.localId);

    const remaining = removePendingSession(entry.localId, storage);
    expect(remaining).toHaveLength(0);
    expect(readPendingQueue(storage)).toHaveLength(0);
  });

  it('résiste aux valeurs JSON corrompues dans le stockage', () => {
    const storage = createMemoryStorage();
    storage.setItem('lineup-session-draft-v1', '{invalide');
    storage.setItem('lineup-session-pending-v1', JSON.stringify([{ localId: 'bad', payload: {} }]));
    expect(readDraft(storage)).toBeNull();
    expect(readPendingQueue(storage)).toEqual([]);
  });
});

describe('manipulation des champs du formulaire', () => {
  it('ajoute ou retire un élément dans un tableau de puces', () => {
    expect(toggleArrayItem(['creme-solaire'], 'cigarette')).toEqual([
      'creme-solaire',
      'cigarette',
    ]);
    expect(toggleArrayItem(['creme-solaire', 'cigarette'], 'creme-solaire')).toEqual([
      'cigarette',
    ]);
  });

  it('met à jour, plafonne ou supprime un compteur de déchet', () => {
    const added = updateWasteCount([], 'plastique', 1);
    expect(added).toEqual([{ type: 'plastique', count: 1 }]);

    const incremented = updateWasteCount(added, 'plastique', 4);
    expect(incremented).toEqual([{ type: 'plastique', count: 4 }]);

    const capped = updateWasteCount(incremented, 'plastique', 999);
    expect(capped).toEqual([{ type: 'plastique', count: MAX_WASTE_COUNT }]);

    const removed = updateWasteCount(capped, 'plastique', 0);
    expect(removed).toEqual([]);
  });

  it('borne les compteurs de fréquentation selon CROWD_LIMITS', () => {
    expect(clampCrowdValue('bathers', -5)).toBe(0);
    expect(clampCrowdValue('bathers', 12.9)).toBe(12);
    expect(clampCrowdValue('bathers', 5000)).toBe(CROWD_LIMITS.bathers);
    expect(clampCrowdValue('fishingBoats', Number.NaN)).toBe(0);
  });
});
