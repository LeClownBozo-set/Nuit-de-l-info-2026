'use client';

import { useSyncExternalStore } from 'react';
import type { SurfSessionInput } from '@/lib/types';
import {
  clearDraft,
  DRAFT_STORAGE_KEY,
  enqueuePendingSession,
  PENDING_QUEUE_KEY,
  PREFS_STORAGE_KEY,
  readDraft,
  readPendingQueue,
  readPrefs,
  removePendingSession,
  writeDraft,
  writePrefs,
  type PendingSessionEntry,
  type SessionDraft,
  type SessionPrefs,
} from '@/lib/validation/draft';

const SESSION_STORAGE_EVENT = 'lineup-session-storage-change';
const EMPTY_PREFS: SessionPrefs = { waterman: '', lastSpotId: '' };
const EMPTY_QUEUE: PendingSessionEntry[] = [];

let cachedPrefsRaw: string | null | undefined;
let cachedPrefs: SessionPrefs = EMPTY_PREFS;

let cachedDraftRaw: string | null | undefined;
let cachedDraft: SessionDraft | null = null;

let cachedQueueRaw: string | null | undefined;
let cachedQueue: PendingSessionEntry[] = EMPTY_QUEUE;

function invalidateCache(): void {
  cachedPrefsRaw = undefined;
  cachedDraftRaw = undefined;
  cachedQueueRaw = undefined;
}

function notifyStorageChange(): void {
  invalidateCache();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SESSION_STORAGE_EVENT));
  }
}

function subscribeStorage(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => {
    invalidateCache();
    callback();
  };
  window.addEventListener(SESSION_STORAGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SESSION_STORAGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

function getPrefsSnapshot(): SessionPrefs {
  if (typeof window === 'undefined') return EMPTY_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw === cachedPrefsRaw) return cachedPrefs;
    cachedPrefsRaw = raw;
    cachedPrefs = readPrefs(window.localStorage);
    return cachedPrefs;
  } catch {
    return EMPTY_PREFS;
  }
}

function getDraftSnapshot(): SessionDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw === cachedDraftRaw) return cachedDraft;
    cachedDraftRaw = raw;
    cachedDraft = readDraft(window.localStorage);
    return cachedDraft;
  } catch {
    return null;
  }
}

function getQueueSnapshot(): PendingSessionEntry[] {
  if (typeof window === 'undefined') return EMPTY_QUEUE;
  try {
    const raw = window.localStorage.getItem(PENDING_QUEUE_KEY);
    if (raw === cachedQueueRaw) return cachedQueue;
    cachedQueueRaw = raw;
    cachedQueue = readPendingQueue(window.localStorage);
    return cachedQueue;
  } catch {
    return EMPTY_QUEUE;
  }
}

function subscribeOnline(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => (typeof navigator === 'undefined' ? true : navigator.onLine),
    () => true,
  );
}

export function useSessionPrefs(): SessionPrefs {
  return useSyncExternalStore(subscribeStorage, getPrefsSnapshot, () => EMPTY_PREFS);
}

export function useStoredDraft(): SessionDraft | null {
  return useSyncExternalStore(subscribeStorage, getDraftSnapshot, () => null);
}

export function usePendingQueue(): PendingSessionEntry[] {
  return useSyncExternalStore(subscribeStorage, getQueueSnapshot, () => EMPTY_QUEUE);
}

export function saveSessionPrefs(prefs: SessionPrefs): void {
  writePrefs(prefs);
  notifyStorageChange();
}

export function saveSessionDraft(draft: SessionDraft): void {
  writeDraft(draft);
  notifyStorageChange();
}

export function clearSessionDraft(): void {
  clearDraft();
  notifyStorageChange();
}

export function queueOfflineSession(payload: SurfSessionInput): PendingSessionEntry {
  const entry = enqueuePendingSession(payload);
  notifyStorageChange();
  return entry;
}

export function dropPendingSession(localId: string): void {
  removePendingSession(localId);
  notifyStorageChange();
}
