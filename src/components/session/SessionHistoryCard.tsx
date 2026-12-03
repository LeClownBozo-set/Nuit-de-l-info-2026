'use client';

import Link from 'next/link';
import {
  PRACTICE_LABELS,
  PRODUCT_LABELS,
  SYMPTOM_LABELS,
  WASTE_LABELS,
} from '@/lib/labels';
import type { Spot, SurfSession } from '@/lib/types';
import { formatDuration, isOffSeasonSessionDate } from '@/lib/validation/exposure';
import { PRACTICE_ICONS, SOURCE_LABELS } from './constants';

interface SessionHistoryCardProps {
  session: SurfSession;
  spot?: Spot;
}

export function SessionHistoryCard({ session, spot }: Readonly<SessionHistoryCardProps>) {
  const spotName = spot ? `${spot.name} · ${spot.city}` : session.spotId;
  const offSeason = isOffSeasonSessionDate(session.date);
  const boatsCount =
    session.crowd.fishingBoats + session.crowd.leisureBoats + session.crowd.sailBoats;

  return (
    <article className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Link
            href={`/spots/${session.spotId}`}
            className="font-display text-lg font-extrabold hover:text-[var(--sea)] hover:underline"
          >
            {spotName}
          </Link>
          <p className="mt-0.5 text-sm text-[var(--mute)]">
            {session.date} · {session.startTime}–{session.endTime} (
            <strong>{formatDuration(session.durationMin)}</strong>)
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs font-bold">
          <span className="rounded-full bg-[var(--foam)] px-2.5 py-1 text-[var(--sea)]">
            {PRACTICE_ICONS[session.practice]} {PRACTICE_LABELS[session.practice]}
          </span>
          {offSeason && (
            <span className="rounded-full bg-[var(--ok)] px-2.5 py-1 text-white">
              Hors saison
            </span>
          )}
          <span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[var(--mute)]">
            {SOURCE_LABELS[session.source]}
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[var(--mute)]">
        <span>
          Fréquentation : {session.crowd.bathers} baigneurs · {session.crowd.practitioners}{' '}
          pratiquants · {boatsCount} bateaux
        </span>
        {session.products.length > 0 && (
          <span>
            Produits : {session.products.map((p) => PRODUCT_LABELS[p]).join(', ')}
          </span>
        )}
        {session.waste.length > 0 && (
          <span className="font-semibold text-[var(--coral)]">
            Déchets : {session.waste.map((w) => `${WASTE_LABELS[w.type]} ×${w.count}`).join(', ')}
          </span>
        )}
        {session.symptoms.length > 0 && (
          <span className="font-semibold text-[var(--coral)]">
            Symptômes : {session.symptoms.map((s) => SYMPTOM_LABELS[s]).join(', ')}
          </span>
        )}
      </div>

      {session.notes && (
        <p className="mt-2.5 border-t border-[var(--line)] pt-2 text-sm text-[var(--foreground)]">
          « {session.notes} »
        </p>
      )}
    </article>
  );
}
