'use client';

import Link from 'next/link';
import type { TokenAward } from '@/lib/casino/tokens';
import {
  PRACTICE_LABELS,
  PRODUCT_LABELS,
  SYMPTOM_LABELS,
  WASTE_LABELS,
} from '@/lib/labels';
import type { Spot, SurfSession } from '@/lib/types';
import { formatDuration } from '@/lib/validation/exposure';

export interface SubmittedSessionSummary {
  session: SurfSession;
  monthlyExposureMin: number;
  monthlySessionsCount: number;
  tokenAward: TokenAward;
}

interface SessionRecapProps {
  result: SubmittedSessionSummary;
  spot?: Spot;
  onNewSession: () => void;
}

export function SessionRecap({ result, spot, onNewSession }: Readonly<SessionRecapProps>) {
  const { session, monthlyExposureMin, monthlySessionsCount, tokenAward } = result;
  const spotLabel = spot ? `${spot.name} (${spot.city})` : session.spotId;
  const totalCrowd =
    session.crowd.bathers +
    session.crowd.practitioners +
    session.crowd.fishingBoats +
    session.crowd.leisureBoats +
    session.crowd.sailBoats;

  return (
    <section
      aria-labelledby="recap-heading"
      className="space-y-6 rounded-2xl border border-[var(--line)] bg-[var(--background)] p-5 sm:p-6"
    >
      <div className="rounded-xl border border-[var(--ok)] bg-[var(--foam)] p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--ok)]">
          Fiche transmise à Surfrider
        </p>
        <h2 id="recap-heading" className="mt-1 text-2xl font-extrabold sm:text-3xl">
          Merci {session.waterman}, votre débrief est enregistré !
        </h2>
        <p className="mt-1 text-sm text-[var(--mute)]">
          {spotLabel} · {session.date} · {session.startTime}–{session.endTime} (
          {formatDuration(session.durationMin)}) · {PRACTICE_LABELS[session.practice]}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--foam)] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
            Temps d’exposition ce mois-ci
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[var(--sea)]">
            {formatDuration(monthlyExposureMin)}
          </p>
          <p className="mt-1 text-xs text-[var(--mute)]">
            Cumul sur {monthlySessionsCount} session{monthlySessionsCount > 1 ? 's' : ''} ce mois-ci
            pour {session.waterman}.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--sea)] bg-[var(--foam)] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--sea)]">
            Récompense Casino Surfrider
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[var(--ok)]">
            🪙 +{tokenAward.tokens} jeton{tokenAward.tokens > 1 ? 's' : ''}
          </p>
          <ul className="mt-2 space-y-1 text-xs text-[var(--foreground)]">
            {tokenAward.reasons.map((reason) => (
              <li key={reason}>• {reason}</li>
            ))}
          </ul>
          <Link
            href="/collection"
            className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-[var(--sea)] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
          >
            Dépenser mes jetons dans la collection
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--line)] p-4">
        <h3 className="text-base font-extrabold">Récapitulatif des observations</h3>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold uppercase text-[var(--mute)]">Fréquentation</dt>
            <dd className="mt-1 font-medium">
              {totalCrowd === 0
                ? 'Spot calme (0 observé)'
                : `${session.crowd.bathers} baigneurs, ${session.crowd.practitioners} pratiquants, ${session.crowd.fishingBoats + session.crowd.leisureBoats + session.crowd.sailBoats} bateaux`}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase text-[var(--mute)]">Produits</dt>
            <dd className="mt-1 font-medium">
              {session.products.length === 0
                ? 'Aucun produit déclaré'
                : session.products.map((p) => PRODUCT_LABELS[p]).join(', ')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase text-[var(--mute)]">Déchets observés</dt>
            <dd className="mt-1 font-medium">
              {session.waste.length === 0
                ? 'Aucun déchet signalé'
                : session.waste.map((w) => `${WASTE_LABELS[w.type]} (×${w.count})`).join(', ')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase text-[var(--mute)]">Symptômes</dt>
            <dd className="mt-1 font-medium">
              {session.symptoms.length === 0
                ? 'Aucun symptôme'
                : session.symptoms.map((s) => SYMPTOM_LABELS[s]).join(', ')}
            </dd>
          </div>
        </dl>
        {session.notes && (
          <p className="mt-3 border-t border-[var(--line)] pt-2.5 text-sm text-[var(--mute)]">
            Note : « {session.notes} »
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onNewSession}
          className="min-h-11 rounded-xl bg-[var(--sea)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90"
        >
          Nouveau débrief
        </button>
        <Link
          href="/session/history"
          className="inline-flex min-h-11 items-center rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-bold hover:border-[var(--sea)]"
        >
          Voir mes sessions
        </Link>
        <Link
          href={`/spots/${session.spotId}`}
          className="inline-flex min-h-11 items-center rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-bold hover:border-[var(--sea)]"
        >
          Retour au spot
        </Link>
      </div>
    </section>
  );
}
