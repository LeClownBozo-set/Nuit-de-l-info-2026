import Link from 'next/link';
import { TONE_CLASSES } from '@/components/cells';
import { waterTone } from '@/lib/conditions';
import { formatDateTime, formatScore } from '@/lib/stats/format';
import type { SpotQualityRow } from '@/lib/stats/spotQuality';

interface QualityTableProps {
  title: string;
  rows: SpotQualityRow[];
}

/** Classement des spots par qualité d'eau, chaque score renvoie vers sa preuve. */
export function QualityTable({ title, rows }: Readonly<QualityTableProps>) {
  return (
    <section aria-labelledby="quality-title" className="border-t border-[var(--line)] pt-6">
      <h2 id="quality-title" className="text-2xl font-extrabold">
        {title}
      </h2>
      <p className="mb-3 text-sm text-[var(--mute)]">
        Fiches des 30 derniers jours, doublons et relevés incohérents exclus. Cliquez sur un score pour le vérifier.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] border-separate [border-spacing:0_3px] text-sm [&_td]:pr-3 [&_th]:pr-3">
          <thead>
            <tr className="text-left text-[var(--mute)]">
              <th scope="col" className="py-1">Spot</th>
              <th scope="col">Qualité de l&apos;eau</th>
              <th scope="col">Fiches retenues</th>
              <th scope="col">Anomalies écartées</th>
              <th scope="col">Dernier relevé</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.spotId} className="border-t border-[var(--line)]">
                <th scope="row" className="py-2 text-left font-normal">
                  {r.name} <span className="text-[var(--mute)]">({r.city})</span>
                </th>
                <td>
                  <Link
                    href={`/dashboard/qualite/${r.spotId}`}
                    className={`inline-block min-w-24 rounded-sm px-2 py-1 text-center font-display font-semibold underline-offset-2 hover:underline ${TONE_CLASSES[waterTone(r.score)]}`}
                  >
                    {formatScore(r.score)}
                    <span className="sr-only"> : vérifier ce chiffre pour {r.name}</span>
                  </Link>
                </td>
                <td className="tabular-nums">{r.usedCount}</td>
                <td className="tabular-nums">{r.anomaliesCount}</td>
                <td>{formatDateTime(r.lastReportAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
