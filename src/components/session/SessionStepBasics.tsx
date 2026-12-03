'use client';

import { PRACTICE_LABELS } from '@/lib/labels';
import { PRACTICES, type Practice, type Spot } from '@/lib/types';
import type { SessionDraft } from '@/lib/validation/draft';
import { formatDuration } from '@/lib/validation/exposure';
import {
  buildQuickTimeRange,
  computeDurationMin,
  computeTimeRangeFromEnd,
  MAX_WATERMAN_LENGTH,
} from '@/lib/validation/session';
import { PRACTICE_ICONS, QUICK_DURATIONS } from './constants';

interface SessionStepBasicsProps {
  draft: SessionDraft;
  spots: readonly Spot[];
  onPatch: (patch: Partial<SessionDraft>) => void;
}

export function SessionStepBasics({ draft, spots, onPatch }: Readonly<SessionStepBasicsProps>) {
  function handleQuickDuration(minutes: number) {
    const range = computeTimeRangeFromEnd(draft.endTime, minutes);
    onPatch({
      startTime: range.startTime,
      endTime: range.endTime,
      durationMin: range.durationMin,
    });
  }

  function handleSnapNow() {
    const range = buildQuickTimeRange(new Date(), draft.durationMin);
    onPatch({
      date: range.date,
      startTime: range.startTime,
      endTime: range.endTime,
      durationMin: range.durationMin,
    });
  }

  function handleStartTimeChange(nextStart: string) {
    const nextDuration = computeDurationMin(nextStart, draft.endTime);
    onPatch({
      startTime: nextStart,
      durationMin: nextDuration ?? draft.durationMin,
    });
  }

  function handleEndTimeChange(nextEnd: string) {
    const nextDuration = computeDurationMin(draft.startTime, nextEnd);
    onPatch({
      endTime: nextEnd,
      durationMin: nextDuration ?? draft.durationMin,
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="session-spot" className="block text-sm font-bold">
            Spot
          </label>
          <select
            id="session-spot"
            value={draft.spotId}
            onChange={(e) => onPatch({ spotId: e.target.value })}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-base font-medium focus:border-[var(--sea)] focus:outline-none"
          >
            {spots.map((spot) => (
              <option key={spot.id} value={spot.id}>
                {spot.name} · {spot.city}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="session-waterman" className="block text-sm font-bold">
            Votre prénom / pseudo waterman
          </label>
          <input
            id="session-waterman"
            type="text"
            autoComplete="nickname"
            maxLength={MAX_WATERMAN_LENGTH}
            placeholder="Ex. Maïa"
            value={draft.waterman}
            onChange={(e) => onPatch({ waterman: e.target.value })}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-base focus:border-[var(--sea)] focus:outline-none"
          />
          <p className="mt-1 text-xs text-[var(--mute)]">
            Mémorisé sur cet appareil pour votre historique et vos jetons.
          </p>
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-bold">Pratique</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRACTICES.map((practice: Practice) => {
            const selected = draft.practice === practice;
            return (
              <button
                key={practice}
                type="button"
                aria-pressed={selected}
                onClick={() => onPatch({ practice })}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
                  selected
                    ? 'border-[var(--sea)] bg-[var(--sea)] text-white shadow-sm'
                    : 'border-[var(--line)] bg-[var(--background)] hover:border-[var(--sea)]'
                }`}
              >
                <span aria-hidden="true">{PRACTICE_ICONS[practice]}</span>
                <span>{PRACTICE_LABELS[practice]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--foam)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold">Durée dans l’eau</p>
            <p className="text-xs text-[var(--mute)]">
              Créneau actuel : {draft.startTime} → {draft.endTime} ({formatDuration(draft.durationMin)})
            </p>
          </div>
          <button
            type="button"
            onClick={handleSnapNow}
            className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-xs font-bold text-[var(--sea)] hover:border-[var(--sea)]"
          >
            Fin = maintenant
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Durée rapide">
          {QUICK_DURATIONS.map((preset) => {
            const active = draft.durationMin === preset.minutes;
            return (
              <button
                key={preset.minutes}
                type="button"
                aria-pressed={active}
                onClick={() => handleQuickDuration(preset.minutes)}
                className={`min-h-12 rounded-xl border px-3 py-2 text-base font-extrabold transition ${
                  active
                    ? 'border-[var(--sea)] bg-[var(--sea)] text-white'
                    : 'border-[var(--line)] bg-[var(--background)] hover:border-[var(--sea)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 pt-1 sm:grid-cols-3">
          <div>
            <label htmlFor="session-date" className="block text-xs font-bold text-[var(--mute)]">
              Date
            </label>
            <input
              id="session-date"
              type="date"
              value={draft.date}
              onChange={(e) => onPatch({ date: e.target.value })}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-sm font-medium"
            />
          </div>
          <div>
            <label htmlFor="session-start" className="block text-xs font-bold text-[var(--mute)]">
              Début
            </label>
            <input
              id="session-start"
              type="time"
              value={draft.startTime}
              onChange={(e) => handleStartTimeChange(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-sm font-medium"
            />
          </div>
          <div>
            <label htmlFor="session-end" className="block text-xs font-bold text-[var(--mute)]">
              Fin
            </label>
            <input
              id="session-end"
              type="time"
              value={draft.endTime}
              onChange={(e) => handleEndTimeChange(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-sm font-medium"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
