'use client';

import { useState, useTransition } from 'react';
import { askProductAction } from './actions';
import type { ProductAnswer } from './answer';

const SOURCE_LABELS = {
  ia: 'Réponse de l’IA, à partir de la fiche',
  fiche: 'Recherche dans la fiche, sans IA',
} as const;

export function AskProduct({ productId, example }: Readonly<{ productId: string; example: string }>) {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<ProductAnswer | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      setResult(await askProductAction({ productId, question }));
    });
  };

  return (
    <div className="grid gap-3">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 basis-64 flex-col text-sm font-semibold">
          Votre question
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            minLength={3}
            maxLength={300}
            required
            placeholder={`Ex. : ${example}`}
            className="mt-1 min-h-11 rounded-md border border-[var(--line)] bg-[var(--background)] px-3 font-normal"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-[var(--sea)] px-4 font-semibold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending ? 'Recherche…' : 'Demander'}
        </button>
      </form>
      <div aria-live="polite">
        {result && (
          <div className="grid gap-2 rounded-lg border border-[var(--line)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--mute)]">
              {SOURCE_LABELS[result.source]}
            </p>
            <p className="whitespace-pre-line">{result.answer}</p>
            {result.excerpts.length > 0 && (
              <ul className="grid gap-1 border-l-4 border-[var(--line)] pl-3 text-sm text-[var(--mute)]">
                {result.excerpts.map((excerpt) => (
                  <li key={excerpt}>{excerpt}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
