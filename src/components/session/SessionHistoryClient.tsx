'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Spot, SurfSession } from '@/lib/types';
import {
  computeExposureSummary,
  formatDuration,
  type ExposureSummary,
  type SpotFrequency,
} from '@/lib/validation/exposure';
import { MAX_WATERMAN_LENGTH } from '@/lib/validation/session';
import { DEMO_WATERMEN } from './constants';
import { SessionHistoryCard } from './SessionHistoryCard';
import { saveSessionPrefs, useSessionPrefs } from './useSessionStorage';

interface SessionHistoryClientProps {
  spots: readonly Spot[];
}

interface FetchState {
  forWaterman: string;
  sessions: SurfSession[];
  error: string | null;
}

function ExposureKpiGrid({ summary }: Readonly<{ summary: ExposureSummary }>) {
  return (
    <section aria-label="Synthèse de votre exposition" className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--foam)] p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
          Exposition totale
        </p>
        <p className="mt-1.5 font-display text-3xl font-extrabold text-[var(--sea)]">
          {formatDuration(summary.totalDurationMin)}
        </p>
        <p className="mt-1 text-xs text-[var(--mute)]">
          {summary.sessionsCount} session{summary.sessionsCount > 1 ? 's' : ''} enregistrée
          {summary.sessionsCount > 1 ? 's' : ''}
        </p>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--foam)] p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
          Ce mois-ci
        </p>
        <p className="mt-1.5 font-display text-3xl font-extrabold">
          {formatDuration(summary.monthlyDurationMin)}
        </p>
        <p className="mt-1 text-xs text-[var(--mute)]">
          {summary.monthlySessionsCount} sortie{summary.monthlySessionsCount > 1 ? 's' : ''} ce mois
        </p>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--foam)] p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--mute)]">
          Hors saison (oct.–mai)
        </p>
        <p className="mt-1.5 font-display text-3xl font-extrabold text-[var(--ok)]">
          {summary.offSeasonSessionsCount}
        </p>
        <p className="mt-1 text-xs text-[var(--mute)]">
          Utiles au plaidoyer Surfrider toute l’année
        </p>
      </div>
    </section>
  );
}

function TopSpotsSection({ topSpots }: Readonly<{ topSpots: readonly SpotFrequency[] }>) {
  if (topSpots.length === 0) return null;
  const maxSessions = topSpots[0]?.sessionsCount ?? 1;

  return (
    <section
      aria-labelledby="top-spots-heading"
      className="rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-5"
    >
      <h2 id="top-spots-heading" className="text-xl font-extrabold">
        Spots les plus fréquentés
      </h2>
      <ul className="mt-3 space-y-3">
        {topSpots.map((spot) => {
          const widthPct = Math.max(12, Math.round((spot.sessionsCount / maxSessions) * 100));
          return (
            <li key={spot.spotId} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <Link
                  href={`/spots/${spot.spotId}`}
                  className="font-bold hover:text-[var(--sea)] hover:underline"
                >
                  {spot.name}
                  {spot.city ? ` (${spot.city})` : ''}
                </Link>
                <div className="flex items-center gap-3 text-xs text-[var(--mute)]">
                  <span>
                    <strong className="text-[var(--foreground)]">{spot.sessionsCount}</strong>{' '}
                    session{spot.sessionsCount > 1 ? 's' : ''} ·{' '}
                    {formatDuration(spot.totalDurationMin)}
                  </span>
                  <Link
                    href={`/session/new?spot=${encodeURIComponent(spot.spotId)}`}
                    className="font-bold text-[var(--sea)] hover:underline"
                  >
                    Débriefer
                  </Link>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--foam)]">
                <div
                  className="h-full rounded-full bg-[var(--sea)]"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const EMPTY_SESSIONS: SurfSession[] = [];

interface HistoryResultsProps {
  activeWaterman: string;
  loading: boolean;
  error: string | null;
  sessions: readonly SurfSession[];
  spots: readonly Spot[];
  spotMap: ReadonlyMap<string, Spot>;
}

function HistoryResults({
  activeWaterman,
  loading,
  error,
  sessions,
  spots,
  spotMap,
}: Readonly<HistoryResultsProps>) {
  const summary = useMemo(() => computeExposureSummary(sessions, spots), [sessions, spots]);

  if (!activeWaterman) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--line)] p-6 text-center">
        <p className="font-display text-lg font-extrabold">
          Renseignez votre pseudo waterman pour afficher votre historique
        </p>
        <p className="mt-1 text-sm text-[var(--mute)]">
          Saisissez le nom utilisé lors de vos débriefs ou essayez un profil de démo ci-dessus.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <p role="status" aria-live="polite" className="text-sm font-medium text-[var(--mute)]">
        Chargement des sessions de {activeWaterman}…
      </p>
    );
  }

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-[var(--coral)] bg-[var(--foam)] p-4 text-sm font-bold text-[var(--coral)]"
      >
        {error}
      </p>
    );
  }

  return (
    <>
      <ExposureKpiGrid summary={summary} />
      <TopSpotsSection topSpots={summary.topSpots} />

      <section aria-labelledby="sessions-list-heading" className="space-y-3">
        <h2 id="sessions-list-heading" className="text-xl font-extrabold">
          Journal des sessions de {activeWaterman} ({sessions.length})
        </h2>

        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] p-6 text-center">
            <p className="font-semibold">
              Aucune session enregistrée pour « {activeWaterman} » pour le moment.
            </p>
            <Link
              href="/session/new"
              className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[var(--sea)] px-4 py-2 text-sm font-bold text-white"
            >
              Enregistrer ma première session
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <SessionHistoryCard
                key={session.id}
                session={session}
                spot={spotMap.get(session.spotId)}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export function SessionHistoryClient({ spots }: Readonly<SessionHistoryClientProps>) {
  const prefs = useSessionPrefs();
  const [inputOverride, setInputOverride] = useState<string | null>(null);
  const [fetchState, setFetchState] = useState<FetchState>({
    forWaterman: '',
    sessions: EMPTY_SESSIONS,
    error: null,
  });

  const activeWaterman = prefs.waterman.trim();
  const inputValue = inputOverride ?? prefs.waterman;
  const spotMap = useMemo(() => new Map(spots.map((s) => [s.id, s])), [spots]);

  useEffect(() => {
    if (!activeWaterman) return;
    const controller = new AbortController();

    fetch(`/api/sessions?waterman=${encodeURIComponent(activeWaterman)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('http_error');
        const data = (await response.json()) as { sessions?: SurfSession[] };
        return Array.isArray(data.sessions) ? data.sessions : EMPTY_SESSIONS;
      })
      .then((sessions) => {
        setFetchState({ forWaterman: activeWaterman, sessions, error: null });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setFetchState({
          forWaterman: activeWaterman,
          sessions: EMPTY_SESSIONS,
          error: 'Impossible de charger vos sessions pour le moment.',
        });
      });

    return () => controller.abort();
  }, [activeWaterman]);

  const loading = activeWaterman.length > 0 && fetchState.forWaterman !== activeWaterman;
  const sessions = loading ? EMPTY_SESSIONS : fetchState.sessions;
  const error = loading ? null : fetchState.error;

  function selectWaterman(name: string) {
    saveSessionPrefs({ waterman: name.trim(), lastSpotId: prefs.lastSpotId });
    setInputOverride(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--sea)]">
            Carnet de bord post-session
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Mes sessions</h1>
          <p className="mt-1 text-sm text-[var(--mute)]">
            Suivez votre temps d’exposition cumulé, vos spots favoris et vos observations Surfrider.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/session/new"
            className="inline-flex min-h-11 items-center rounded-xl bg-[var(--coral)] px-4 py-2 text-sm font-bold text-white hover:opacity-90"
          >
            + Nouveau débrief
          </Link>
          <Link
            href="/collection"
            className="inline-flex min-h-11 items-center rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-bold hover:border-[var(--sea)]"
          >
            Collection Casino
          </Link>
        </div>
      </div>

      <section
        aria-label="Choix du profil waterman"
        className="rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-5"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            selectWaterman(inputValue);
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="min-w-52 flex-1">
            <label htmlFor="history-waterman" className="block text-sm font-bold">
              Nom du waterman (mémorisé localement)
            </label>
            <input
              id="history-waterman"
              type="text"
              maxLength={MAX_WATERMAN_LENGTH}
              placeholder="Saisissez votre prénom / pseudo"
              value={inputValue}
              onChange={(e) => setInputOverride(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-base focus:border-[var(--sea)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-11 rounded-xl bg-[var(--sea)] px-5 py-2 text-sm font-bold text-white hover:opacity-90"
          >
            Afficher
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--mute)]">Profils de démo :</span>
          {DEMO_WATERMEN.map((name) => {
            const isSelected = activeWaterman.toLowerCase() === name.toLowerCase();
            return (
              <button
                key={name}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectWaterman(name)}
                className={`min-h-11 rounded-full border px-3.5 py-1 text-xs font-bold transition ${
                  isSelected
                    ? 'border-[var(--sea)] bg-[var(--sea)] text-white'
                    : 'border-[var(--line)] bg-[var(--foam)] hover:border-[var(--sea)]'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      </section>

      <HistoryResults
        activeWaterman={activeWaterman}
        loading={loading}
        error={error}
        sessions={sessions}
        spots={spots}
        spotMap={spotMap}
      />
    </div>
  );
}
