'use client';

import { useState } from 'react';
import {
  filterAndSortSpots,
  type CoastMapGeometry,
  type SpotOverview,
  type SpotSortKey,
} from '@/lib/conditions';
import { SpotCard } from './SpotCard';
import { SpotCoastMap } from './SpotCoastMap';

interface SpotsExplorerProps {
  overviews: SpotOverview[];
  mapGeometry: CoastMapGeometry;
}

const SORT_OPTIONS: { key: SpotSortKey; label: string }[] = [
  { key: 'surf', label: 'Ça rentre le mieux' },
  { key: 'water', label: 'Meilleure eau' },
  { key: 'north-south', label: 'Nord → Sud' },
];

/** Filtre et tri légers côté client sur les spots déjà précalculés côté serveur. */
export function SpotsExplorer({ overviews, mapGeometry }: Readonly<SpotsExplorerProps>) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SpotSortKey>('surf');
  const [showMobileMap, setShowMobileMap] = useState(false);

  const visible = filterAndSortSpots(overviews, query, sortBy);
  const highlightedIds = new Set(visible.map((item) => item.spot.id));

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--line)] bg-[var(--foam)] p-3 sm:flex-row sm:items-center sm:justify-between">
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
                    ? 'bg-[var(--sea)] text-white'
                    : 'border border-[var(--line)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--sea)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
          <button
            type="button"
            aria-expanded={showMobileMap}
            onClick={() => setShowMobileMap((prev) => !prev)}
            className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-xs font-bold hover:border-[var(--sea)] lg:hidden"
          >
            {showMobileMap ? 'Masquer la carte' : 'Carte'}
          </button>
        </div>
      </div>

      {showMobileMap && (
        <div className="lg:hidden">
          <SpotCoastMap geometry={mapGeometry} overviews={overviews} highlightedIds={highlightedIds} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        {visible.length === 0 ? (
          <div className="rounded-xl border border-[var(--line)] p-6 text-center text-sm text-[var(--mute)]">
            Aucun spot ne correspond à « {query} ».{' '}
            <button
              type="button"
              onClick={() => setQuery('')}
              className="font-semibold text-[var(--sea)] underline"
            >
              Tout afficher
            </button>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {visible.map((overview) => (
              <li key={overview.spot.id}>
                <SpotCard overview={overview} />
              </li>
            ))}
          </ul>
        )}

        <aside className="hidden lg:sticky lg:top-4 lg:block">
          <SpotCoastMap geometry={mapGeometry} overviews={overviews} highlightedIds={highlightedIds} />
        </aside>
      </div>
    </div>
  );
}
