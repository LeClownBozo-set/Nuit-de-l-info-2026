import type { Crowd, Spot, SurfSessionInput, WasteObservation, WasteType } from '../types';
import {
  buildQuickTimeRange,
  CROWD_LIMITS,
  MAX_WASTE_COUNT,
  parseSessionInput,
} from './session';

export const DRAFT_STORAGE_KEY = 'lineup-session-draft-v1';
export const PREFS_STORAGE_KEY = 'lineup-session-prefs-v1';
export const PENDING_QUEUE_KEY = 'lineup-session-pending-v1';

export const TOTAL_FORM_STEPS = 4;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SessionPrefs {
  waterman: string;
  lastSpotId: string;
}

export interface SessionDraft extends SurfSessionInput {
  step: number;
  updatedAt: string;
}

export interface PendingSessionEntry {
  localId: string;
  queuedAt: string;
  payload: SurfSessionInput;
}

export const EMPTY_CROWD: Crowd = {
  bathers: 0,
  practitioners: 0,
  fishingBoats: 0,
  leisureBoats: 0,
  sailBoats: 0,
};

function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, storage: StorageLike | null): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown, storage: StorageLike | null): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore les erreurs de quota localStorage (navigation privée).
  }
}

export function readPrefs(storage: StorageLike | null = getBrowserStorage()): SessionPrefs {
  const parsed = readJson<Partial<SessionPrefs>>(PREFS_STORAGE_KEY, storage);
  return {
    waterman: typeof parsed?.waterman === 'string' ? parsed.waterman : '',
    lastSpotId: typeof parsed?.lastSpotId === 'string' ? parsed.lastSpotId : '',
  };
}

export function writePrefs(
  prefs: SessionPrefs,
  storage: StorageLike | null = getBrowserStorage(),
): void {
  writeJson(
    PREFS_STORAGE_KEY,
    {
      waterman: prefs.waterman.trim(),
      lastSpotId: prefs.lastSpotId.trim(),
    },
    storage,
  );
}

export function resolveInitialSpotId(
  spots: readonly Spot[],
  querySpotId?: string,
  lastSpotId?: string,
): string {
  const knownIds = new Set(spots.map((s) => s.id));
  if (querySpotId && knownIds.has(querySpotId)) return querySpotId;
  if (lastSpotId && knownIds.has(lastSpotId)) return lastSpotId;
  return spots[0]?.id ?? '';
}

export function createInitialDraft(options: {
  spots: readonly Spot[];
  querySpotId?: string;
  prefs?: SessionPrefs;
  now?: Date;
  defaultDurationMin?: number;
}): SessionDraft {
  const now = options.now ?? new Date();
  const prefs = options.prefs ?? { waterman: '', lastSpotId: '' };
  const range = buildQuickTimeRange(now, options.defaultDurationMin ?? 60);

  return {
    spotId: resolveInitialSpotId(options.spots, options.querySpotId, prefs.lastSpotId),
    waterman: prefs.waterman,
    practice: 'surf',
    date: range.date,
    startTime: range.startTime,
    endTime: range.endTime,
    durationMin: range.durationMin,
    crowd: { ...EMPTY_CROWD },
    products: [],
    waste: [],
    symptoms: [],
    notes: '',
    step: 0,
    updatedAt: now.toISOString(),
  };
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function normalizeStep(value: unknown): number {
  if (typeof value !== 'number') return 0;
  const step = Math.trunc(value);
  return step >= 0 && step < TOTAL_FORM_STEPS ? step : 0;
}

export function readDraft(storage: StorageLike | null = getBrowserStorage()): SessionDraft | null {
  const parsed = readJson<Partial<SessionDraft>>(DRAFT_STORAGE_KEY, storage);
  if (!parsed || typeof parsed !== 'object' || typeof parsed.spotId !== 'string') {
    return null;
  }
  return {
    spotId: parsed.spotId,
    waterman: asString(parsed.waterman),
    practice: parsed.practice ?? 'surf',
    date: asString(parsed.date),
    startTime: asString(parsed.startTime),
    endTime: asString(parsed.endTime),
    durationMin: typeof parsed.durationMin === 'number' ? parsed.durationMin : 60,
    crowd: { ...EMPTY_CROWD, ...parsed.crowd },
    products: asArray(parsed.products),
    waste: asArray(parsed.waste),
    symptoms: asArray(parsed.symptoms),
    notes: asString(parsed.notes),
    step: normalizeStep(parsed.step),
    updatedAt: asString(parsed.updatedAt),
  };
}

export function writeDraft(
  draft: SessionDraft,
  storage: StorageLike | null = getBrowserStorage(),
): void {
  writeJson(DRAFT_STORAGE_KEY, draft, storage);
}

export function clearDraft(storage: StorageLike | null = getBrowserStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore les erreurs de stockage.
  }
}

export function readPendingQueue(
  storage: StorageLike | null = getBrowserStorage(),
): PendingSessionEntry[] {
  const parsed = readJson<unknown>(PENDING_QUEUE_KEY, storage);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (entry): entry is PendingSessionEntry =>
      Boolean(entry) &&
      typeof entry === 'object' &&
      typeof (entry as PendingSessionEntry).localId === 'string' &&
      parseSessionInput((entry as PendingSessionEntry).payload).success,
  );
}

export function enqueuePendingSession(
  payload: SurfSessionInput,
  storage: StorageLike | null = getBrowserStorage(),
  now = new Date(),
): PendingSessionEntry {
  const entry: PendingSessionEntry = {
    localId: `q-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    queuedAt: now.toISOString(),
    payload,
  };
  const next = [...readPendingQueue(storage), entry];
  writeJson(PENDING_QUEUE_KEY, next, storage);
  return entry;
}

export function removePendingSession(
  localId: string,
  storage: StorageLike | null = getBrowserStorage(),
): PendingSessionEntry[] {
  const remaining = readPendingQueue(storage).filter((entry) => entry.localId !== localId);
  writeJson(PENDING_QUEUE_KEY, remaining, storage);
  return remaining;
}

export function toggleArrayItem<T>(items: readonly T[], value: T): T[] {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

export function updateWasteCount(
  waste: readonly WasteObservation[],
  type: WasteType,
  nextCount: number,
): WasteObservation[] {
  const clamped = Math.min(MAX_WASTE_COUNT, Math.trunc(nextCount));
  if (clamped <= 0) {
    return waste.filter((item) => item.type !== type);
  }
  const exists = waste.some((item) => item.type === type);
  if (exists) {
    return waste.map((item) => (item.type === type ? { ...item, count: clamped } : item));
  }
  return [...waste, { type, count: clamped }];
}

export function clampCrowdValue(key: keyof Crowd, value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(CROWD_LIMITS[key], Math.trunc(value)));
}

export function draftToInput(draft: SessionDraft): SurfSessionInput {
  const trimmedNotes = draft.notes?.trim();
  const base: SurfSessionInput = {
    spotId: draft.spotId.trim(),
    waterman: draft.waterman.trim(),
    practice: draft.practice,
    date: draft.date,
    startTime: draft.startTime,
    endTime: draft.endTime,
    durationMin: draft.durationMin,
    crowd: { ...draft.crowd },
    products: [...draft.products],
    waste: draft.waste.map((item) => ({ ...item })),
    symptoms: [...draft.symptoms],
  };
  if (trimmedNotes) {
    base.notes = trimmedNotes;
  }
  return base;
}
