import { getConditions, listSessions } from '@/lib/data';
import { formatScore } from '@/lib/stats/format';
import { buildTrustReport } from '@/lib/stats/trust';
import { TrustSources } from './TrustSources';

interface TrustPanelProps {
  spotId: string;
}

/**
 * Panneau « Vérifier ce chiffre » du score de qualité d'eau (défi BGH Data Detective, personne 4).
 * Composant serveur : lit les données via src/lib/data, tout le calcul est dans src/lib/stats.
 */
export async function TrustPanel({ spotId }: Readonly<TrustPanelProps>) {
  const [sessions, conditions] = await Promise.all([listSessions({ spotId }), getConditions(spotId)]);
  const report = buildTrustReport(spotId, sessions, conditions ?? null, new Date());

  return (
    <section aria-labelledby="trust-title" className="rounded-lg border border-[var(--line)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="trust-title" className="text-xl font-extrabold">
          Qualité de l&apos;eau : {formatScore(report.quality.score)}
        </h2>
        <p className="text-sm text-[var(--mute)]">Calcul transparent, à partir des fiches des surfeurs</p>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer font-semibold text-[var(--sea)] focus-visible:outline-2">
          Vérifier ce chiffre
        </summary>
        <div className="mt-4">
          <TrustSources report={report} />
        </div>
      </details>
    </section>
  );
}
