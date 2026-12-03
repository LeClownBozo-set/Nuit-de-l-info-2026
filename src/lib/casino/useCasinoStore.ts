'use client';

import { useSyncExternalStore } from 'react';
import {
  createInitialStorageState,
  readCasinoState,
  STORAGE_KEY,
  updateWallet,
  writeCasinoState,
  type CasinoStorageState,
} from './storage';

const SERVER_SNAPSHOT: CasinoStorageState = createInitialStorageState();
const CHANGE_EVENT = 'lineup-casino-change';

let cachedRaw: string | null | undefined;
let cachedSnapshot: CasinoStorageState = SERVER_SNAPSHOT;

function getClientSnapshot(): CasinoStorageState {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    cachedSnapshot = readCasinoState(window.localStorage);
    return cachedSnapshot;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function getServerSnapshot(): CasinoStorageState {
  return SERVER_SNAPSHOT;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleChange = () => {
    cachedRaw = undefined;
    callback();
  };
  window.addEventListener(CHANGE_EVENT, handleChange);
  window.addEventListener('storage', handleChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handleChange);
    window.removeEventListener('storage', handleChange);
  };
}

export function notifyCasinoChange(): void {
  cachedRaw = undefined;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

export function useCasinoState(): CasinoStorageState {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

export function setActiveWaterman(waterman: string): void {
  const current = readCasinoState();
  const next = updateWallet(current, waterman, (w) => w, true);
  writeCasinoState(next);
  notifyCasinoChange();
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => false);
}
