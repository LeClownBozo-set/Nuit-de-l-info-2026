import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StorageLike } from './storage';
import { isSoundEnabled, playCasinoSound, setSoundEnabled, SOUND_PATHS } from './sound';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('sound — effets sonores désactivables et coupés par défaut', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('est coupé par défaut et mémorise la préférence dans localStorage', () => {
    const storage = createMemoryStorage();
    expect(isSoundEnabled(storage)).toBe(false);
    expect(playCasinoSound('chips', storage)).toBe(false);

    setSoundEnabled(true, storage);
    expect(isSoundEnabled(storage)).toBe(true);

    setSoundEnabled(false, storage);
    expect(isSoundEnabled(storage)).toBe(false);
  });

  it('expose les chemins vers public/sounds', () => {
    expect(SOUND_PATHS.chips).toBe('/sounds/chips.wav');
    expect(SOUND_PATHS['card-flip']).toBe('/sounds/card-flip.wav');
    expect(SOUND_PATHS.jackpot).toBe('/sounds/jackpot.wav');
  });

  it('gère un blocage autoplay asynchrone ou un retour vide de Audio.play()', async () => {
    const storage = createMemoryStorage();
    setSoundEnabled(true, storage);
    vi.stubGlobal('window', {});

    class RejectedAudio {
      volume = 1;
      play(): Promise<void> {
        return Promise.reject(new Error('autoplay blocked'));
      }
    }
    vi.stubGlobal('Audio', RejectedAudio);
    expect(playCasinoSound('jackpot', storage)).toBe(true);
    await Promise.resolve();

    class ThrowingAudio {
      volume = 1;
      play(): Promise<void> {
        throw new Error('unsupported');
      }
    }
    vi.stubGlobal('Audio', ThrowingAudio);
    expect(playCasinoSound('chips', storage)).toBe(false);
  });
});
