'use client';

import { useState, type ReactNode } from 'react';
import {
  filterAndSortSpots,
  type CoastMapGeometry,
  type SpotOverview,
  type SpotSortKey,
} from '@/lib/conditions';
import { BoardLegend, SpotBoard } from './SpotBoard';
import { SpotCoastMap } from './SpotCoastMap';

interface SpotsExplorerProps {
  overviews: SpotOverview[];
  mapGeometry: CoastMapGeometry;
  /** Contenu affiché à côté de la carte, sous le bulletin. */
  children?: ReactNode;
}

const SORT_OPTIONS: { key: SpotSortKey; label: string }[] = [
  { key: 'surf', label: 'Ça rentre le mieux' },
  { key: 'water', label: 'Meilleure eau' },
  { key: 'north-south', label: 'Nord → Sud' },
];

/** Filtre et tri légers côté client sur les spots déjà précalculés côté serveur. */
export function SpotsExplorer({ overviews, mapGeometry, children }: Readonly<SpotsExplorerProps>) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SpotSortKey>('surf');

  const visible = filterAndSortSpots(overviews, query, sortBy);
  const highlightedIds = new Set(visible.map((item) => item.spot.id));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex-1">
          <span className="sr-only">Rechercher un spot ou une ville</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer par spot ou ville (ex. Hossegor, Biarritz…)"
            className="min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--mute)]"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Trier les spots">
          {SORT_OPTIONS.map((option) => {
            const active = sortBy === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => setSortBy(option.key)}
                className={`min-h-11 rounded-lg px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'border border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
                    : 'border border-[var(--line)] text-[var(--foreground)] hover:border-[var(--foreground)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] p-6 text-center text-sm text-[var(--mute)]">
          Aucun spot ne correspond à « {query} ».{' '}
          <button type="button" onClick={() => setQuery('')} className="font-semibold text-[var(--sea)] underline">
            Tout afficher
          </button>
        </div>
      ) : (
        <SpotBoard overviews={visible} />
      )}

      <BoardLegend />

      <div className="grid grid-cols-1 gap-8 pt-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <SpotCoastMap geometry={mapGeometry} overviews={overviews} highlightedIds={highlightedIds} />
        {children}
      </div>
    </div>
  );
}
