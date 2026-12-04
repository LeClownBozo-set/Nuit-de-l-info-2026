import { TrustPanel } from '@/components/trust/TrustPanel';
import { formatFrenchDate, type WaterQualityBadge } from '@/lib/conditions';
import type { SpotStats } from '@/lib/types';
import { formatDecimalFr, WaterQualityPill } from './SpotBadges';

interface SpotWaterSectionProps {
  spotId: string;
  stats: SpotStats;
  waterBadge: WaterQualityBadge;
  rainMm24h: number | null;
}

/**
 * Bloc Qualité de l'eau Surfrider intégrant l'emplacement réservé au TrustPanel (personne 4).
 */
export function SpotWaterSection({ spotId, stats, waterBadge, rainMm24h }: Readonly<SpotWaterSectionProps>) {
  return (
    <section
      aria-labelledby="qualite-eau-heading"
      className="rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="qualite-eau-heading" className="text-xl font-extrabold">
            Qualité de l&apos;eau
          </h2>
          <p className="mt-0.5 text-xs text-[var(--mute)]">Calculée à partir des fiches remplies par les surfeurs.</p>
        </div>
        <WaterQualityPill score={stats.waterQualityScore} badge={waterBadge} detailed />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[var(--foam)] p-3">
          <p className="text-xs font-semibold text-[var(--mute)]">Indice sur 100</p>
          <p className="mt-1 font-display text-3xl font-extrabold">
            {stats.waterQualityScore === null ? 'Pas de score' : `${stats.waterQualityScore}/100`}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--foam)] p-3">
          <p className="text-xs font-semibold text-[var(--mute)]">Fiches analysées</p>
          <p className="mt-1 font-display text-2xl font-extrabold">{stats.sessionsCount}</p>
          <p className="text-xs text-[var(--mute)]">
            {stats.lastReportAt ? `Dernier retour : ${formatFrenchDate(stats.lastReportAt)}` : 'Aucun retour encore'}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--foam)] p-3">
          <p className="text-xs font-semibold text-[var(--mute)]">Pluie sur 24 h</p>
          <p className="mt-1 font-display text-2xl font-extrabold">
            {rainMm24h === null ? 'Non connu' : `${formatDecimalFr(rainMm24h)} mm`}
          </p>
          <p className="text-xs text-[var(--mute)]">
            {rainMm24h !== null && rainMm24h >= 5
              ? 'La pluie lessive les sols : l’eau peut être plus polluée.'
              : 'Pas de fort ruissellement.'}
          </p>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold">Comment ce score est calculé</summary>
        <p className="mt-2 text-xs leading-relaxed text-[var(--mute)]">{stats.provenance.rule}</p>
      </details>

      {/* Emplacement Data Detective (personne 4) autour du score de qualité d'eau */}
      <div className="mt-3">
        <TrustPanel spotId={spotId} />
      </div>
    </section>
  );
}
