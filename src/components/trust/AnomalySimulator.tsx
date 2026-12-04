'use client';

import { useActionState, useId, useState } from 'react';
import { formatPoints, formatScore } from '@/lib/stats/format';
import type { DecisionSummary } from '@/lib/stats/decision';
import { comparePenalties, type SimulationView } from '@/lib/stats/simulate';
import { recordAuditDecision, type DecisionState } from './actions';

interface AnomalySimulatorProps {
  spotId: string;
  simulations: SimulationView[];
  /** Dernière décision consignée pour chaque cas, dans l'ordre des simulations. */
  lastDecisions: (DecisionSummary | null)[];
}

const INITIAL_STATE: DecisionState = { status: 'idle', message: '' };

function ScoreCard({ title, score, tone }: Readonly<{ title: string; score: number | null; tone: string }>) {
  return (
    <div className={`rounded-md border p-3 ${tone}`}>
      <p className="text-sm text-[var(--mute)]">{title}</p>
      <p className="text-2xl font-extrabold tabular-nums">{formatScore(score)}</p>
    </div>
  );
}

function deltaText(sim: SimulationView): string {
  if (sim.delta !== null) return `Écart après correction : ${formatPoints(sim.delta)} point${Math.abs(sim.delta) > 1 ? 's' : ''}`;
  if (sim.before.score !== null) return 'Après correction : plus assez de fiches, le score n’aurait pas dû être publié';
  return sim.after.score === null ? 'Pas assez de fiches pour noter ce spot' : 'La correction rend le score calculable';
}

/** Rejoue un cas d'incohérence, compare avant/après et recueille la décision (défi BGH, attendus 2 et 3). */
export function AnomalySimulator({ spotId, simulations, lastDecisions }: Readonly<AnomalySimulatorProps>) {
  const [selected, setSelected] = useState(0);
  const [choice, setChoice] = useState<'accept' | 'keep-to-verify'>('accept');
  const [state, formAction, pending] = useActionState(async (prev: DecisionState, formData: FormData) => {
    const next = await recordAuditDecision(prev, formData);
    // React réinitialise le formulaire après l'envoi : on remet le choix affiché en cohérence.
    if (next.status === 'saved') setChoice('accept');
    return next;
  }, INITIAL_STATE);
  const groupId = useId();
  const sim = simulations[selected];
  const lastDecision = lastDecisions[selected];
  const sessionIds = sim.anomalies.flatMap((a) => a.sessionIds).join(',');

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="font-semibold">Choisir un cas à rejouer</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {simulations.map((s, i) => (
            <label
              key={s.kind}
              className={`cursor-pointer rounded-full border px-3 py-1 text-sm has-[:focus-visible]:outline-2 ${
                i === selected ? 'border-[var(--sea)] bg-[var(--sea)] text-[var(--on-accent)]' : 'border-[var(--line)]'
              }`}
            >
              <input
                type="radio"
                name={`${groupId}-case`}
                className="sr-only"
                checked={i === selected}
                onChange={() => setSelected(i)}
              />
              {s.title}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="text-sm">
        <strong>Scénario :</strong> {sim.scenario}
      </p>

      <div className="grid grid-cols-2 gap-3" aria-live="polite">
        <ScoreCard title="Résultat initial (anomalie non traitée)" score={sim.before.score} tone="border-[var(--coral)]" />
        <ScoreCard title="Résultat corrigé" score={sim.after.score} tone="border-[var(--ok)]" />
        <p className="col-span-2 text-center font-semibold">{deltaText(sim)}</p>
      </div>

      <table className="w-full text-sm">
        <caption className="mb-1 text-left font-semibold">D&apos;où vient l&apos;écart</caption>
        <thead>
          <tr className="text-left text-[var(--mute)]">
            <th scope="col">Pénalité</th>
            <th scope="col" className="text-right">Avant</th>
            <th scope="col" className="text-right">Après</th>
          </tr>
        </thead>
        <tbody>
          {comparePenalties(sim).map((row) => (
            <tr key={row.label} className={`border-t border-[var(--line)] ${row.before === row.after ? '' : 'font-semibold'}`}>
              <th scope="row" className="py-1 text-left font-[inherit]">{row.label}</th>
              <td className="text-right tabular-nums">{formatPoints(-row.before)}</td>
              <td className="text-right tabular-nums">{formatPoints(-row.after)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-2 text-sm">
        {sim.anomalies.map((a) => (
          <li key={a.message} className="rounded-md bg-[var(--foam)] p-3">
            <p><strong>Détecté :</strong> {a.message}</p>
            <p><strong>Correction proposée :</strong> {a.correction}</p>
          </li>
        ))}
      </ul>

      <p className="text-sm">
        <strong>Dernière décision sur ce cas :</strong>{' '}
        {lastDecision ? (
          <span className={lastDecision.choice === 'accept' ? 'text-[var(--ok)]' : 'text-[var(--warn)]'}>{lastDecision.text}</span>
        ) : (
          'aucune pour l’instant.'
        )}
      </p>

      <form action={formAction} className="space-y-3 rounded-md border border-[var(--line)] p-3">
        <input type="hidden" name="spotId" value={spotId} />
        <input type="hidden" name="anomaly" value={sim.kind} />
        <input type="hidden" name="sessionIds" value={sessionIds} />
        <fieldset>
          <legend className="font-semibold">Votre décision</legend>
          <label className="mt-1 flex items-center gap-2">
            <input type="radio" name="choice" value="accept" checked={choice === 'accept'} onChange={() => setChoice('accept')} />
            Accepter la correction proposée
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="choice"
              value="keep-to-verify"
              checked={choice === 'keep-to-verify'}
              onChange={() => setChoice('keep-to-verify')}
            />
            Laisser l&apos;anomalie « à vérifier »
          </label>
        </fieldset>
        <div>
          <label htmlFor={`${groupId}-reason`} className="block text-sm font-semibold">
            Motif {choice === 'keep-to-verify' ? '(obligatoire)' : '(facultatif)'}
          </label>
          <textarea
            id={`${groupId}-reason`}
            name="reason"
            rows={2}
            maxLength={300}
            required={choice === 'keep-to-verify'}
            className="mt-1 w-full rounded-md border border-[var(--line)] bg-transparent p-2"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-[var(--sea)] px-4 py-2 font-semibold text-[var(--on-accent)] disabled:opacity-60"
        >
          {pending ? 'Enregistrement…' : 'Enregistrer la décision'}
        </button>
        <p role="status" className={state.status === 'error' ? 'text-[var(--coral)]' : 'text-[var(--ok)]'}>
          {state.message}
        </p>
      </form>
    </div>
  );
}
