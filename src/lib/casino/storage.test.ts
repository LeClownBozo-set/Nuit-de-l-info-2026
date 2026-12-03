import { describe, expect, it } from 'vitest';
import {
  createInitialStorageState,
  DEFAULT_WATERMAN,
  getOrCreateWallet,
  normalizeWatermanKey,
  readCasinoState,
  updateWallet,
  WELCOME_TOKENS,
  writeCasinoState,
  type StorageLike,
} from './storage';

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('storage casino par pseudo de waterman', () => {
  it('initialise un état sûr avec les sons désactivés par défaut', () => {
    const state = createInitialStorageState();
    expect(state.soundEnabled).toBe(false);
    expect(state.activeWaterman).toBe(DEFAULT_WATERMAN);
    const key = normalizeWatermanKey(DEFAULT_WATERMAN);
    expect(state.profiles[key].tokens).toBe(WELCOME_TOKENS);
  });

  it('sépare les portefeuilles par pseudo de waterman insensible à la casse', () => {
    let state = createInitialStorageState();
    state = updateWallet(state, 'Maïa', (w) => ({ ...w, tokens: w.tokens + 25 }));
    state = updateWallet(state, 'Lucas', (w) => ({ ...w, tokens: w.tokens + 10 }));

    const maia = getOrCreateWallet(state, ' maïa ').wallet;
    const lucas = getOrCreateWallet(state, 'LUCAS').wallet;
    expect(maia.tokens).toBe(WELCOME_TOKENS + 25);
    expect(lucas.tokens).toBe(WELCOME_TOKENS + 10);
  });

  it('persiste et relit proprement depuis localStorage, même si JSON corrompu', () => {
    const storage = createMemoryStorage();
    storage.setItem('lineup-casino-v1', '{broken-json');
    expect(readCasinoState(storage).soundEnabled).toBe(false);

    const state = updateWallet(createInitialStorageState(), 'Inès', (w) => ({ ...w, tokens: 80 }));
    writeCasinoState(state, storage);
    const reloaded = readCasinoState(storage);
    expect(reloaded.activeWaterman).toBe('Inès');
    expect(getOrCreateWallet(reloaded, 'Inès').wallet.tokens).toBe(80);
  });
});
