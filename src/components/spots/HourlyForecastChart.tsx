import {
  buildForecastChartGeometry,
  degreesToCardinal,
  type HourlyForecastPoint,
} from '@/lib/conditions';
import { DirectionArrow, formatDecimalFr } from './SpotBadges';

interface HourlyForecastChartProps {
  hourly: readonly HourlyForecastPoint[];
}

/**
 * Graphique SVG léger houle + vent sur les prochaines heures (composant serveur, 0 Ko JS client)
 * accompagné d'une frise horaire lisible sur mobile sans survol.
 */
export function HourlyForecastChart({ hourly }: Readonly<HourlyForecastChartProps>) {
  const geom = buildForecastChartGeometry(hourly);

  if (geom.points.length === 0) {
    return (
      <section aria-labelledby="previsions-horaires-heading" className="rounded-xl border border-[var(--line)] p-4">
        <h2 id="previsions-horaires-heading" className="text-xl font-extrabold">
          Prochaines heures : houle et vent
        </h2>
        <p className="mt-2 text-sm text-[var(--mute)]">Prévisions horaires momentanément indisponibles.</p>
      </section>
    );
  }

  const midY = (geom.plotTop + geom.plotBottom) / 2;
  const tickStep = Math.max(1, Math.round(geom.points.length / 6));
  const tablePoints = geom.points.filter((_, idx) => idx % 3 === 0);

  return (
    <section
      aria-labelledby="previsions-horaires-heading"
      className="rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="previsions-horaires-heading" className="text-xl font-extrabold">
            Prochaines heures : houle et vent
          </h2>
          <p className="mt-0.5 text-xs text-[var(--mute)]">
            Évolution sur les {geom.points.length} prochaines heures (heure locale)
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-[var(--foam)] px-2.5 py-1 text-[var(--sea)]">
            Pic houle : {formatDecimalFr(geom.peakWaveM)} m
          </span>
          <span className="rounded-full bg-[var(--foam)] px-2.5 py-1 text-[var(--coral)]">
            Vent max : {geom.maxObservedWindKmh} km/h
          </span>
          {geom.bestHourLabel && (
            <span className="rounded-full bg-[var(--foam)] px-2.5 py-1 text-[var(--foreground)]">
              Meilleur créneau : {geom.bestHourLabel}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--foam)]/50 p-2">
        <svg
          viewBox={`0 0 ${geom.width} ${geom.height}`}
          role="img"
          aria-label={`Graphique des prévisions houle et vent : pic à ${formatDecimalFr(geom.peakWaveM)} m, vent maximal ${geom.maxObservedWindKmh} km/h`}
          className="h-auto w-full"
        >
          <line x1="42" y1={geom.plotTop} x2={geom.width - 42} y2={geom.plotTop} stroke="var(--line)" strokeDasharray="3 3" />
          <line x1="42" y1={midY} x2={geom.width - 42} y2={midY} stroke="var(--line)" strokeDasharray="3 3" />
          <line x1="42" y1={geom.plotBottom} x2={geom.width - 42} y2={geom.plotBottom} stroke="var(--line)" />

          <text x="36" y={geom.plotTop + 4} textAnchor="end" fontSize="10" fontWeight="700" fill="var(--sea)">
            {formatDecimalFr(geom.maxWaveM)} m
          </text>
          <text x="36" y={midY + 4} textAnchor="end" fontSize="10" fill="var(--sea)">
            {formatDecimalFr(geom.maxWaveM / 2)} m
          </text>
          <text x="36" y={geom.plotBottom + 3} textAnchor="end" fontSize="10" fill="var(--mute)">
            0 m
          </text>

          <text x={geom.width - 36} y={geom.plotTop + 4} fontSize="10" fontWeight="700" fill="var(--coral)">
            {geom.maxWindKmh} km/h
          </text>
          <text x={geom.width - 36} y={midY + 4} fontSize="10" fill="var(--coral)">
            {Math.round(geom.maxWindKmh / 2)}
          </text>

          <path d={geom.waveAreaPath} fill="var(--sea)" fillOpacity="0.14" />
          <path d={geom.waveLinePath} fill="none" stroke="var(--sea)" strokeWidth="2.5" strokeLinejoin="round" />
          <path
            d={geom.windLinePath}
            fill="none"
            stroke="var(--coral)"
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinejoin="round"
          />

          {geom.points.map((pt, idx) => (
            <g key={pt.at}>
              <circle cx={pt.x} cy={pt.waveY} r="3" fill="var(--sea)" />
              <circle cx={pt.x} cy={pt.windY} r="2.2" fill="var(--coral)" />
              {idx % tickStep === 0 && (
                <text x={pt.x} y={geom.height - 10} textAnchor="middle" fontSize="10" fill="var(--mute)">
                  {pt.hourLabel}
                </text>
              )}
            </g>
          ))}
        </svg>

        <div className="mt-1 flex flex-wrap items-center justify-center gap-5 text-xs text-[var(--mute)]">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-1 w-4 rounded bg-[var(--sea)]" />
            Hauteur de houle (m)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-4 border-t-2 border-dashed border-[var(--coral)]" />
            Vent (km/h)
          </span>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-left text-xs">
          <caption className="sr-only">Détail horaire toutes les 3 heures</caption>
          <thead>
            <tr className="border-b border-[var(--line)] text-[var(--mute)]">
              <th scope="col" className="py-1.5 pr-3 font-semibold">
                Heure
              </th>
              {tablePoints.map((pt) => (
                <th key={pt.at} scope="col" className="px-2 py-1.5 font-bold text-[var(--foreground)]">
                  {pt.hourLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[var(--line)]/60">
              <th scope="row" className="py-2 pr-3 font-semibold text-[var(--sea)]">
                Houle
              </th>
              {tablePoints.map((pt) => (
                <td key={pt.at} className="px-2 py-2 whitespace-nowrap">
                  <strong className="font-display">{formatDecimalFr(pt.waveHeightM)} m</strong>{' '}
                  <span className="text-[var(--mute)]">· {pt.wavePeriodS} s</span>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="py-2 pr-3 font-semibold text-[var(--coral)]">
                Vent
              </th>
              {tablePoints.map((pt) => {
                const card = degreesToCardinal(pt.windDirDeg);
                return (
                  <td key={pt.at} className="px-2 py-2 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <DirectionArrow deg={pt.windDirDeg} label={`Vent ${card}`} />
                      <strong>{pt.windKmh}</strong>
                      <span className="text-[var(--mute)]">{card}</span>
                    </span>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
