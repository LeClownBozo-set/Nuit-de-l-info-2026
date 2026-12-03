import { formatDateTime, formatDay, formatPoints, formatScore } from '@/lib/stats/format';
import type { TrustReport } from '@/lib/stats/trust';

interface TrustSourcesProps {
  report: TrustReport;
}

const RAIN_ORIGIN: Record<TrustReport['quality']['rainMode'], string> = {
  measured: 'mesurée',
  fallback: 'absente : valeur de repli prudente',
  'missing-as-zero': 'absente, comptée 0 mm',
};

/** Données source et règle de calcul du score (défi BGH, attendu n°1). */
export function TrustSources({ report }: Readonly<TrustSourcesProps>) {
  const { quality, rows, weather } = report;
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-[var(--mute)]">Score affiché</dt>
          <dd className="text-lg font-bold">{formatScore(quality.score)}</dd>
        </div>
        <div>
          <dt className="text-[var(--mute)]">Fiches retenues</dt>
          <dd className="text-lg font-bold">{rows.length}</dd>
        </div>
        <div>
          <dt className="text-[var(--mute)]">Dernier relevé</dt>
          <dd>{formatDateTime(report.lastReportAt)}</dd>
        </div>
        <div>
          <dt className="text-[var(--mute)]">Calculé le</dt>
          <dd>{formatDateTime(report.computedAt)}</dd>
        </div>
      </dl>

      {quality.penalties.length > 0 && (
        <table className="w-full text-sm">
          <caption className="mb-1 text-left font-semibold">Détail du calcul : 100 points, moins…</caption>
          <tbody>
            {quality.penalties.map((p) => (
              <tr key={p.key} className="border-t border-[var(--line)]">
                <th scope="row" className="py-1 text-left font-normal">
                  {p.label}
                </th>
                <td className="py-1 text-right tabular-nums">{formatPoints(-p.points)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <section aria-labelledby="trust-weather">
        <h4 id="trust-weather" className="font-semibold">
          Conditions météo utilisées
        </h4>
        <p className="text-sm">
          Pluie sur 24 h : <strong>{quality.rainUsedMm} mm</strong> ({RAIN_ORIGIN[quality.rainMode]}).
          {' '}Relevé du {formatDateTime(weather.at)}, source {weather.origin === 'live' ? 'Open-Meteo' : 'données de démonstration'}.
        </p>
      </section>

      <section aria-labelledby="trust-rule">
        <h4 id="trust-rule" className="font-semibold">
          Règle de calcul
        </h4>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {report.ruleLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="trust-rows">
        <h4 id="trust-rows" className="font-semibold">
          Fiches utilisées ({rows.length})
        </h4>
        {rows.length === 0 ? (
          <p className="text-sm text-[var(--mute)]">Aucune fiche sur les 30 derniers jours.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm [&_td]:pr-3 [&_th]:pr-3">
              <thead>
                <tr className="text-left text-[var(--mute)]">
                  <th scope="col" className="py-1">Date</th>
                  <th scope="col">Waterman</th>
                  <th scope="col">Poids</th>
                  <th scope="col">Déchets</th>
                  <th scope="col">Symptômes</th>
                  <th scope="col">Produits chimiques</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--line)]">
                    <td className="py-1">{formatDay(r.date)}</td>
                    <td>{r.waterman}</td>
                    <td className="tabular-nums">×{r.weight.toLocaleString('fr-FR')}</td>
                    <td className="tabular-nums">{r.wasteCount}</td>
                    <td>{r.symptoms.join(', ') || '—'}</td>
                    <td>{r.chemicals.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
