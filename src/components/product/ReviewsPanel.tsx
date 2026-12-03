'use client';

import { useState, useTransition } from 'react';
import { digestReviewsAction } from './actions';
import type { ReviewDigest } from './reviews';
import { ReviewList } from './ReviewList';
import type { ReaderLevel } from './types';

interface ReviewsPanelProps {
  productId: string;
  usages: string[];
  /** Synthèse sans IA calculée au rendu : la page n'appelle jamais l'IA d'elle-même */
  initial: ReviewDigest;
}

const SOURCE_LABELS = {
  ia: 'Synthèse rédigée par l’IA à partir des avis',
  regles: 'Synthèse calculée à partir des notes, sans IA',
} as const;

function PointList({ title, points }: Readonly<{ title: string; points: string[] }>) {
  if (points.length === 0) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1 grid list-disc gap-1 pl-5">
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </div>
  );
}

export function ReviewsPanel({ productId, usages, initial }: Readonly<ReviewsPanelProps>) {
  const [level, setLevel] = useState<ReaderLevel>('debutant');
  const [usage, setUsage] = useState('');
  const [digest, setDigest] = useState(initial);
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const next = await digestReviewsAction({ productId, level, usage: usage || undefined });
      if (next) setDigest(next);
    });
  };

  return (
    <div className="grid gap-4">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3 rounded-lg bg-[var(--foam)] p-4">
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-1 text-sm font-semibold">Vous…</legend>
          {(
            [
              ['debutant', 'débutez'],
              ['confirme', 'pratiquez régulièrement'],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="level"
                value={value}
                checked={level === value}
                onChange={() => setLevel(value)}
                className="size-5"
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="flex flex-col text-sm font-semibold">
          Usage
          <select
            value={usage}
            onChange={(e) => setUsage(e.target.value)}
            className="mt-1 min-h-11 rounded-md border border-[var(--line)] bg-[var(--background)] px-3 font-normal"
          >
            <option value="">Tous</option>
            {usages.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-[var(--sea)] px-4 font-semibold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending ? 'Analyse en cours…' : 'Trier et résumer pour moi'}
        </button>
      </form>

      <div aria-live="polite" className="grid gap-3 rounded-lg border border-[var(--line)] p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--mute)]">{SOURCE_LABELS[digest.source]}</p>
        <p>{digest.summary}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <PointList title="Points forts" points={digest.pros} />
          <PointList title="Points faibles" points={digest.cons} />
        </div>
      </div>

      <ReviewList reviews={digest.reviews} />
      <p className="text-sm text-[var(--mute)]">
        Avis d’exemple rédigés par l’équipe pour la démo : les données Decathlon ne donnent que la note moyenne et le
        nombre d’avis.
      </p>
    </div>
  );
}
