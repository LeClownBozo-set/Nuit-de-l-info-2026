import { ANOMALY_LABELS, CHOICE_LABELS } from '@/lib/stats/decision';
import { formatDateTime } from '@/lib/stats/format';
import type { AuditDecision } from '@/lib/types';

interface DecisionLogProps {
  decisions: AuditDecision[];
}

/** Journal des décisions d'audit, consultable sous le panneau (défi BGH, traçabilité). */
export function DecisionLog({ decisions }: Readonly<DecisionLogProps>) {
  return (
    <section aria-labelledby="decision-log-title" className="mt-4">
      <h3 id="decision-log-title" className="font-semibold">
        Journal des décisions ({decisions.length})
      </h3>
      {decisions.length === 0 ? (
        <p className="text-sm text-[var(--mute)]">Aucune décision enregistrée pour ce spot.</p>
      ) : (
        <ol className="mt-2 space-y-2 text-sm">
          {decisions.map((d) => (
            <li key={d.id} className="border-l-4 border-[var(--line)] pl-3">
              <p>
                <time dateTime={d.at}>{formatDateTime(d.at)}</time> · {ANOMALY_LABELS[d.anomaly]} ·{' '}
                <strong className={d.choice === 'accept' ? 'text-[var(--ok)]' : 'text-[var(--warn)]'}>
                  {CHOICE_LABELS[d.choice]}
                </strong>
              </p>
              <p>Motif : {d.reason}</p>
              {d.sessionIds.length > 0 && (
                <p className="text-[var(--mute)]">Fiches concernées : {d.sessionIds.join(', ')}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
