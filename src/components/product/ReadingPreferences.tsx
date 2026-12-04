'use client';

import { useRef, useSyncExternalStore, type ReactNode } from 'react';
import { ListenButton } from './ListenButton';
import { DEFAULT_READING, parseReading, readingStyle, stepTextScale, TEXT_SCALES, type ReadingSettings } from './reading';

const STORAGE_KEY = 'line-up:lecture';
const listeners = new Set<() => void>();
/** Repli quand le navigateur refuse le stockage (navigation privée) : le réglage vaut pour la visite. */
let memory: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? memory;
  } catch {
    return memory;
  }
}

function save(settings: ReadingSettings): void {
  memory = JSON.stringify(settings);
  try {
    window.localStorage.setItem(STORAGE_KEY, memory);
  } catch {
    // stockage indisponible : on garde la valeur en mémoire
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

const BUTTON =
  'min-h-11 rounded-md border border-[var(--line)] px-3 text-sm font-semibold aria-pressed:bg-[var(--sea)] aria-pressed:text-[var(--on-accent)] focus-visible:outline-2 focus-visible:outline-offset-2';

export function ReadingPreferences({ children }: Readonly<{ children: ReactNode }>) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const settings = raw ? parseReading(raw) : DEFAULT_READING;
  const update = (patch: Partial<ReadingSettings>) => save({ ...settings, ...patch });
  const zone = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={zone}
      data-easy={settings.easyRead}
      style={readingStyle(settings)}
      className="group/reading rounded-lg bg-[var(--background)] text-[var(--foreground)]"
    >
      <div role="group" aria-label="Confort de lecture" className="mb-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={settings.easyRead}
          onClick={() => update({ easyRead: !settings.easyRead })}
          className={BUTTON}
        >
          Lecture simplifiée
        </button>
        <button
          type="button"
          aria-pressed={settings.highContrast}
          onClick={() => update({ highContrast: !settings.highContrast })}
          className={BUTTON}
        >
          Contraste élevé
        </button>
        <span className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Réduire le texte"
            disabled={settings.textScale === TEXT_SCALES[0]}
            onClick={() => update({ textScale: stepTextScale(settings.textScale, -1) })}
            className={`${BUTTON} disabled:opacity-40`}
          >
            A−
          </button>
          <span className="min-w-12 text-center text-sm" aria-live="polite">
            {Math.round(settings.textScale * 100)} %
          </span>
          <button
            type="button"
            aria-label="Agrandir le texte"
            disabled={settings.textScale === TEXT_SCALES.at(-1)}
            onClick={() => update({ textScale: stepTextScale(settings.textScale, 1) })}
            className={`${BUTTON} disabled:opacity-40`}
          >
            A+
          </button>
        </span>
        <ListenButton target={zone} className={BUTTON} />
      </div>
      {children}
    </div>
  );
}
