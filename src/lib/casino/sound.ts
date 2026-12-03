import { readCasinoState, writeCasinoState, type StorageLike } from './storage';

export type CasinoSoundEffect = 'chips' | 'card-flip' | 'jackpot';

export const SOUND_PATHS: Record<CasinoSoundEffect, string> = {
  chips: '/sounds/chips.wav',
  'card-flip': '/sounds/card-flip.wav',
  jackpot: '/sounds/jackpot.wav',
};

export function isSoundEnabled(storage?: StorageLike | null): boolean {
  return readCasinoState(storage).soundEnabled;
}

export function setSoundEnabled(enabled: boolean, storage?: StorageLike | null): boolean {
  const current = readCasinoState(storage);
  const next = { ...current, soundEnabled: enabled };
  writeCasinoState(next, storage);
  return next.soundEnabled;
}

export function playCasinoSound(effect: CasinoSoundEffect, storage?: StorageLike | null): boolean {
  if (!isSoundEnabled(storage)) return false;
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;

  try {
    const audio = new Audio(SOUND_PATHS[effect]);
    audio.volume = 0.45;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Ignore le blocage autoplay éventuel du navigateur.
      });
    }
    return true;
  } catch {
    return false;
  }
}
