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
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--sea)]">
            Surveillance citoyenne Surfrider
          </p>
          <h2 id="qualite-eau-heading" className="mt-1 text-xl font-extrabold">
            Qualité de l&apos;eau sur ce spot
          </h2>
        </div>
        <WaterQualityPill score={stats.waterQualityScore} badge={waterBadge} detailed />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[var(--foam)] p-3">
          <p className="text-xs font-semibold text-[var(--mute)]">Indice communautaire</p>
          <p className="mt-1 font-display text-3xl font-extrabold">
            {stats.waterQualityScore === null ? '—' : `${stats.waterQualityScore}/100`}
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
          <p className="text-xs font-semibold text-[var(--mute)]">Lessivage pluie (24 h)</p>
          <p className="mt-1 font-display text-2xl font-extrabold">
            {rainMm24h === null ? 'Non connu' : `${formatDecimalFr(rainMm24h)} mm`}
          </p>
          <p className="text-xs text-[var(--mute)]">
            {rainMm24h !== null && rainMm24h >= 5
              ? 'Pluie récente pouvant dégrader la qualité bactériologique'
              : 'Pas de fort ruissellement détecté'}
          </p>
        </div>
      </div>

      <p className="mt-3 rounded-lg border border-[var(--line)] bg-[var(--foam)]/50 px-3 py-2 text-xs text-[var(--mute)]">
        <strong className="text-[var(--foreground)]">Règle de calcul :</strong> {stats.provenance.rule}
      </p>

      {/* Emplacement Data Detective (personne 4) autour du score de qualité d'eau */}
      <div className="mt-3">
        <TrustPanel spotId={spotId} />
      </div>
    </section>
  );
}
