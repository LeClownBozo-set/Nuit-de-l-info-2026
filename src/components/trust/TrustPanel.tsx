import { getConditions, listAuditDecisions, listSessions } from '@/lib/data';
import { formatScore } from '@/lib/stats/format';
import { buildTrustReport } from '@/lib/stats/trust';
import { ANOMALY_LABELS, latestDecisionFor, summarizeDecision } from '@/lib/stats/decision';
import { AnomalySimulator } from './AnomalySimulator';
import { DecisionLog } from './DecisionLog';
import { TrustSources } from './TrustSources';

interface TrustPanelProps {
  spotId: string;
  /** Panneau « Vérifier ce chiffre » déplié d'emblée (page dédiée du tableau de bord). */
  open?: boolean;
}

/**
 * Panneau « Vérifier ce chiffre » du score de qualité d'eau (défi BGH Data Detective, personne 4).
 * Composant serveur : lit les données via src/lib/data, tout le calcul est dans src/lib/stats.
 */
export async function TrustPanel({ spotId, open = false }: Readonly<TrustPanelProps>) {
  const [sessions, conditions, decisions] = await Promise.all([
    listSessions({ spotId }),
    getConditions(spotId),
    listAuditDecisions(spotId),
  ]);
  const report = buildTrustReport(spotId, sessions, conditions ?? null, new Date());

  return (
    <section aria-labelledby="trust-title" className="rounded-lg border border-[var(--line)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="trust-title" className="text-xl font-extrabold">
          Qualité de l&apos;eau : {formatScore(report.quality.score)}
        </h2>
        <p className="text-sm text-[var(--mute)]">Calcul transparent, à partir des fiches des surfeurs</p>
      </div>
      <details className="mt-3" open={open}>
        <summary className="cursor-pointer font-semibold text-[var(--sea)] focus-visible:outline-2">
          Vérifier ce chiffre
        </summary>
        <div className="mt-4 space-y-6">
          <TrustSources report={report} />
          {report.anomalies.length > 0 && (
            <section aria-labelledby="trust-real-anomalies">
              <h3 id="trust-real-anomalies" className="font-semibold">
                Anomalies trouvées dans les fiches de ce spot (déjà corrigées dans le score)
              </h3>
              <ul className="list-disc pl-5 text-sm">
                {report.anomalies.map((a) => (
                  <li key={a.message}>
                    {ANOMALY_LABELS[a.kind]} : {a.message} {a.correction}{' '}
                    <em>
                      {summarizeDecision(latestDecisionFor(decisions, a.kind, a.sessionIds))?.text ??
                        'Corrigée automatiquement, sans décision humaine pour l’instant.'}
                    </em>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="trust-simulator">
            <h3 id="trust-simulator" className="text-lg font-extrabold">
              Et si les données étaient fausses ? Rejouer une anomalie
            </h3>
            <AnomalySimulator
              spotId={spotId}
              simulations={report.simulations}
              lastDecisions={report.simulations.map((sim) => summarizeDecision(latestDecisionFor(decisions, sim.kind)))}
            />
          </section>
        </div>
      </details>
      <DecisionLog decisions={decisions} />
    </section>
  );
}
