import Link from 'next/link';
import type { CoastMapGeometry, SpotOverview } from '@/lib/conditions';

interface SpotCoastMapProps {
  geometry: CoastMapGeometry;
  overviews: readonly SpotOverview[];
  highlightedIds?: ReadonlySet<string>;
}

function pinFill(overview: SpotOverview | undefined): string {
  if (!overview) return 'var(--mute)';
  if (overview.alerts.hasAlert || (overview.stats.waterQualityScore !== null && overview.stats.waterQualityScore < 50)) {
    return 'var(--coral)';
  }
  if (overview.surfScore.score >= 3) return 'var(--sea)';
  if (overview.surfScore.score === 2) return 'var(--warn)';
  return 'var(--mute)';
}

/**
 * Carte SVG légère de la côte atlantique (zéro dépendance externe, zéro tuile réseau : GreenSkill).
 * Chaque marqueur est un lien direct vers la fiche du spot.
 */
export function SpotCoastMap({ geometry, overviews, highlightedIds }: Readonly<SpotCoastMapProps>) {
  const byId = new Map(overviews.map((item) => [item.spot.id, item]));

  return (
    <figure className="rounded-xl border border-[var(--line)] bg-[var(--foam)] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <figcaption className="font-display text-sm font-extrabold">Côte atlantique</figcaption>
        <span className="text-[11px] text-[var(--mute)]">Cliquez sur un spot</span>
      </div>

      <svg
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        role="img"
        aria-label="Carte des spots de surf de la côte atlantique française, de La Torche à Guéthary"
        className="h-auto w-full rounded-lg border border-[var(--line)] bg-[var(--background)]"
      >
        <rect width={geometry.width} height={geometry.height} fill="var(--foam)" />
        <path d={geometry.landPath} fill="var(--background)" />
        <path
          d={geometry.coastlinePath}
          fill="none"
          stroke="var(--sea)"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        <text x="16" y="34" fontSize="10" fontWeight="700" fill="var(--mute)">
          OCÉAN ATLANTIQUE
        </text>

        {geometry.pins.map((pin) => {
          const overview = byId.get(pin.spotId);
          const muted = highlightedIds !== undefined && !highlightedIds.has(pin.spotId);
          const fill = pinFill(overview);
          const labelX = Math.max(pin.x + 14, 178);
          const scoreText = overview ? `${overview.surfScore.score}/5` : '';

          return (
            <g key={pin.spotId} opacity={muted ? 0.35 : 1}>
              <line
                x1={pin.x}
                y1={pin.y}
                x2={labelX - 4}
                y2={pin.labelY}
                stroke="var(--line)"
                strokeWidth="1"
              />
              <Link
                href={`/spots/${pin.spotId}`}
                aria-label={`${pin.name}, ${pin.city}${overview ? ` — score ${overview.surfScore.score} sur 5` : ''}`}
              >
                <circle cx={pin.x} cy={pin.y} r="6.5" fill={fill} stroke="var(--background)" strokeWidth="2" />
                <text
                  x={labelX}
                  y={pin.labelY + 3.5}
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--foreground)"
                >
                  {pin.name}
                </text>
                {scoreText && (
                  <text
                    x={geometry.width - 10}
                    y={pin.labelY + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fontWeight="800"
                    fill={fill}
                  >
                    {scoreText}
                  </text>
                )}
              </Link>
            </g>
          );
        })}
      </svg>

      <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-[var(--mute)]">
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--sea)]" />
          Ça rentre (3–5)
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--warn)]" />
          Jouable (2)
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--coral)]" />
          Alerte eau
        </span>
      </div>
    </figure>
  );
}
