import { Icon } from '@/components/icons';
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

/** Jauge 0-100 avec les seuils de lecture : dégradée sous 50, vigilance sous 75, bonne au-delà. */
function WaterGauge({ score }: Readonly<{ score: number }>) {
  let tone = 'bg-[var(--ok)]';
  if (score < 50) tone = 'bg-[var(--coral)]';
  else if (score < 75) tone = 'bg-[var(--warn)]';
  return (
    <div className="mt-2" aria-hidden="true">
      <div className="relative h-2 rounded-full bg-[var(--line)]">
        <div className={`h-2 rounded-full ${tone}`} style={{ width: `${score}%` }} />
        <span className="absolute top-0 left-1/2 h-2 w-px bg-[var(--background)]" />
        <span className="absolute top-0 left-3/4 h-2 w-px bg-[var(--background)]" />
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-[var(--mute)]">
        <span>0</span>
        <span>dégradée · vigilance · bonne</span>
        <span>100</span>
      </div>
    </div>
  );
}

/**
 * Bloc Qualité de l'eau Surfrider intégrant l'emplacement réservé au TrustPanel (personne 4).
 */
export function SpotWaterSection({ spotId, stats, waterBadge, rainMm24h }: Readonly<SpotWaterSectionProps>) {
  return (
    <section
      aria-labelledby="qualite-eau-heading"
      className="border-t border-[var(--line)] pt-6"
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
          <p className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
            <Icon name="drop" size={18} className="text-[var(--sea)]" />
            Indice sur 100
          </p>
          {stats.waterQualityScore === null ? (
            <>
              <p className="mt-1 font-display text-2xl font-extrabold">Pas de score</p>
              <p className="text-xs text-[var(--mute)]">Il faut au moins 3 fiches sur 30 jours.</p>
            </>
          ) : (
            <>
              <p className="mt-1 font-display text-3xl font-extrabold">{stats.waterQualityScore}/100</p>
              <WaterGauge score={stats.waterQualityScore} />
            </>
          )}
        </div>

        <div className="rounded-xl bg-[var(--foam)] p-3">
          <p className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
            <Icon name="form" size={18} className="text-[var(--sea)]" />
            Fiches analysées
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold">{stats.sessionsCount}</p>
          <p className="text-xs text-[var(--mute)]">
            {stats.lastReportAt ? `Dernier retour : ${formatFrenchDate(stats.lastReportAt)}` : 'Aucun retour encore'}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--foam)] p-3">
          <p className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
            <Icon name="rain" size={18} className="text-[var(--sea)]" />
            Pluie sur 24 h
          </p>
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
