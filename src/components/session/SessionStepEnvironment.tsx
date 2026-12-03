'use client';

import { SYMPTOM_LABELS, WASTE_LABELS } from '@/lib/labels';
import {
  SYMPTOMS,
  WASTE_TYPES,
  type Symptom,
  type WasteObservation,
  type WasteType,
} from '@/lib/types';
import { toggleArrayItem, updateWasteCount } from '@/lib/validation/draft';
import { MAX_NOTES_LENGTH, MAX_WASTE_COUNT } from '@/lib/validation/session';
import { SYMPTOM_ICONS, WASTE_ICONS } from './constants';

interface WasteChipRowProps {
  type: WasteType;
  count: number;
  onSetCount: (nextCount: number) => void;
}

function WasteChipRow({ type, count, onSetCount }: Readonly<WasteChipRowProps>) {
  const label = WASTE_LABELS[type];
  const active = count > 0;

  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
        active
          ? 'border-[var(--coral)] bg-[var(--foam)]'
          : 'border-[var(--line)] bg-[var(--background)]'
      }`}
    >
      <button
        type="button"
        aria-pressed={active}
        onClick={() => onSetCount(active ? count + 1 : 1)}
        className="flex min-h-11 flex-1 items-center gap-2 text-left text-sm font-bold"
      >
        <span aria-hidden="true" className="text-lg">
          {WASTE_ICONS[type]}
        </span>
        <span>{label}</span>
      </button>

      {active ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Retirer un déchet ${label}`}
            onClick={() => onSetCount(count - 1)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--background)] text-lg font-extrabold"
          >
            −
          </button>
          <span className="min-w-8 text-center text-base font-extrabold" aria-live="polite">
            {count}
          </span>
          <button
            type="button"
            aria-label={`Ajouter un déchet ${label}`}
            disabled={count >= MAX_WASTE_COUNT}
            onClick={() => onSetCount(count + 1)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-[var(--coral)] text-lg font-extrabold text-white disabled:opacity-40"
          >
            +
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Signaler ${label}`}
          onClick={() => onSetCount(1)}
          className="min-h-11 rounded-lg border border-[var(--line)] px-3 text-sm font-bold text-[var(--mute)] hover:border-[var(--coral)] hover:text-[var(--coral)]"
        >
          + 1
        </button>
      )}
    </div>
  );
}

interface SessionStepEnvironmentProps {
  waste: readonly WasteObservation[];
  symptoms: readonly Symptom[];
  notes: string;
  onWasteChange: (nextWaste: WasteObservation[]) => void;
  onSymptomsChange: (nextSymptoms: Symptom[]) => void;
  onNotesChange: (nextNotes: string) => void;
}

export function SessionStepEnvironment({
  waste,
  symptoms,
  notes,
  onWasteChange,
  onSymptomsChange,
  onNotesChange,
}: Readonly<SessionStepEnvironmentProps>) {
  const wasteCounts = new Map(waste.map((item) => [item.type, item.count]));
  const noSymptoms = symptoms.length === 0;

  return (
    <div className="space-y-6">
      <section aria-labelledby="waste-heading" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 id="waste-heading" className="text-base font-extrabold">
            Déchets ou pollutions visibles
          </h3>
          {waste.length > 0 && (
            <button
              type="button"
              onClick={() => onWasteChange([])}
              className="min-h-11 rounded-lg px-2 text-xs font-bold text-[var(--mute)] underline"
            >
              Tout effacer
            </button>
          )}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {WASTE_TYPES.map((type) => (
            <WasteChipRow
              key={type}
              type={type}
              count={wasteCounts.get(type) ?? 0}
              onSetCount={(nextCount) => onWasteChange(updateWasteCount(waste, type, nextCount))}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="symptoms-heading" className="space-y-2.5">
        <h3 id="symptoms-heading" className="text-base font-extrabold">
          Symptômes ressentis
        </h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Symptômes">
          <button
            type="button"
            aria-pressed={noSymptoms}
            onClick={() => onSymptomsChange([])}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
              noSymptoms
                ? 'border-[var(--ok)] bg-[var(--ok)] text-white'
                : 'border-[var(--line)] bg-[var(--background)] hover:border-[var(--ok)]'
            }`}
          >
            <span aria-hidden="true">✓</span>
            <span>Aucun</span>
          </button>

          {SYMPTOMS.map((symptom) => {
            const selected = symptoms.includes(symptom);
            return (
              <button
                key={symptom}
                type="button"
                aria-pressed={selected}
                onClick={() => onSymptomsChange(toggleArrayItem(symptoms, symptom))}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
                  selected
                    ? 'border-[var(--coral)] bg-[var(--coral)] text-white'
                    : 'border-[var(--line)] bg-[var(--background)] hover:border-[var(--coral)]'
                }`}
              >
                <span aria-hidden="true">{SYMPTOM_ICONS[symptom]}</span>
                <span>{SYMPTOM_LABELS[symptom]}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="session-notes" className="text-base font-extrabold">
            Notes complémentaires (facultatif)
          </label>
          <span className="text-xs text-[var(--mute)]">
            {notes.length} / {MAX_NOTES_LENGTH}
          </span>
        </div>
        <textarea
          id="session-notes"
          rows={3}
          maxLength={MAX_NOTES_LENGTH}
          placeholder="Odeur inhabituelle, mousse, rejet pluvial, conditions particulières…"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-3 py-2.5 text-sm focus:border-[var(--sea)] focus:outline-none"
        />
      </div>
    </div>
  );
}
