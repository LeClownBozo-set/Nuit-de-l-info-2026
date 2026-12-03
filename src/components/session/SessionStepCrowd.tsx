'use client';

import type { Crowd } from '@/lib/types';
import { clampCrowdValue } from '@/lib/validation/draft';
import { CROWD_LIMITS } from '@/lib/validation/session';
import {
  CROWD_FIELDS,
  CROWD_RANGE_PRESETS,
  type CrowdFieldDefinition,
} from './constants';

interface CrowdCounterRowProps {
  field: CrowdFieldDefinition;
  value: number;
  onChange: (nextValue: number) => void;
}

function CrowdCounterRow({ field, value, onChange }: Readonly<CrowdCounterRowProps>) {
  const max = CROWD_LIMITS[field.key];
  const inputId = `crowd-${field.key}`;

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={inputId} className="flex items-center gap-2 text-base font-bold">
          <span aria-hidden="true" className="text-xl">
            {field.icon}
          </span>
          <span>{field.label}</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Retirer un ${field.singular}`}
            disabled={value <= 0}
            onClick={() => onChange(clampCrowdValue(field.key, value - 1))}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--foam)] text-xl font-extrabold transition hover:border-[var(--sea)] disabled:opacity-40"
          >
            −
          </button>

          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={0}
            max={max}
            value={value}
            onChange={(e) => onChange(clampCrowdValue(field.key, Number(e.target.value)))}
            className="min-h-11 w-20 rounded-xl border border-[var(--line)] bg-[var(--background)] px-2 text-center text-lg font-extrabold"
          />

          <button
            type="button"
            aria-label={`Ajouter un ${field.singular}`}
            disabled={value >= max}
            onClick={() => onChange(clampCrowdValue(field.key, value + 1))}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--sea)] bg-[var(--sea)] text-xl font-extrabold text-white transition hover:opacity-90 disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>

      <div
        className="mt-3 grid grid-cols-4 gap-2"
        role="group"
        aria-label={`Fourchettes rapides pour ${field.label}`}
      >
        {CROWD_RANGE_PRESETS.map((preset) => {
          const isMatch = value >= preset.min && value <= preset.max;
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={isMatch}
              onClick={() => onChange(clampCrowdValue(field.key, preset.value))}
              className={`min-h-11 rounded-lg border px-2 py-1.5 text-sm font-bold transition ${
                isMatch
                  ? 'border-[var(--sea)] bg-[var(--foam)] text-[var(--sea)]'
                  : 'border-[var(--line)] bg-[var(--background)] text-[var(--mute)] hover:border-[var(--sea)]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SessionStepCrowdProps {
  crowd: Crowd;
  onChange: (nextCrowd: Crowd) => void;
}

export function SessionStepCrowd({ crowd, onChange }: Readonly<SessionStepCrowdProps>) {
  function handleFieldChange(key: keyof Crowd, nextValue: number) {
    onChange({ ...crowd, [key]: nextValue });
  }

  return (
    <div className="space-y-3">
      {CROWD_FIELDS.map((field) => (
        <CrowdCounterRow
          key={field.key}
          field={field}
          value={crowd[field.key]}
          onChange={(nextValue) => handleFieldChange(field.key, nextValue)}
        />
      ))}
    </div>
  );
}
