import Link from 'next/link';
import { formatFrenchDate, type SpotAlertSummary } from '@/lib/conditions';
import { PRACTICE_LABELS, SYMPTOM_LABELS, WASTE_LABELS } from '@/lib/labels';
import type { SpotStats } from '@/lib/types';

interface SpotReportsSectionProps {
  spotId: string;
  alerts: SpotAlertSummary;
  stats: SpotStats;
}

/** Derniers signalements terrain (déchets, symptômes, notes) issus des fiches post-session. */
export function SpotReportsSection({ spotId, alerts, stats }: Readonly<SpotReportsSectionProps>) {
  return (
    <section
      aria-labelledby="signalements-heading"
      className="rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="signalements-heading" className="text-xl font-extrabold">
            Derniers signalements sur le spot
          </h2>
          <p className="mt-0.5 text-xs text-[var(--mute)]">
            Observations déchets et symptômes partagées par les pratiquants ({alerts.recentSessionsCount}{' '}
            {alerts.recentSessionsCount > 1 ? 'fiches' : 'fiche'} sur les {alerts.recentWindowDays} derniers jours)
          </p>
        </div>
        <Link href="/dashboard" className="text-xs font-bold text-[var(--sea)] hover:underline">
          Tableau de bord Surfrider →
        </Link>
      </div>

      {alerts.hasAlert && alerts.alertHeadline && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-[var(--coral)]/40 bg-[var(--coral)]/10 p-3.5 text-sm"
        >
          <p className="font-bold text-[var(--coral)]">Alerte terrain récente</p>
          <p className="mt-0.5 text-[var(--foreground)]">{alerts.alertHeadline}.</p>
        </div>
      )}

      {stats.topWaste.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--mute)]">Déchets les plus observés :</span>
          {stats.topWaste.map((item) => (
            <span
              key={item.key}
              className="rounded-full border border-[var(--line)] bg-[var(--foam)] px-2.5 py-0.5 font-semibold"
            >
              {WASTE_LABELS[item.key]} ({item.count})
            </span>
          ))}
        </div>
      )}

      {alerts.recentReports.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-[var(--line)] p-4 text-sm text-[var(--mute)]">
          Aucun déchet ni symptôme signalé récemment sur ce spot.{' '}
          <Link href={`/session/new?spot=${encodeURIComponent(spotId)}`} className="font-bold text-[var(--sea)] underline">
            Partager votre observation après la session
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {alerts.recentReports.map((report) => (
            <li
              key={report.id}
              className="rounded-xl border border-[var(--line)] bg-[var(--foam)]/40 p-3 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold">
                  {report.waterman} · {PRACTICE_LABELS[report.practice]}
                </span>
                <span className="text-[var(--mute)]">
                  {formatFrenchDate(report.date)}
                  {report.isRecent ? ' · récent' : ''}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                {report.symptoms.map((symptom) => (
                  <span
                    key={symptom}
                    className="rounded-full border border-[var(--coral)]/40 bg-[var(--coral)]/12 px-2 py-0.5 font-semibold text-[var(--coral)]"
                  >
                    Symptôme : {SYMPTOM_LABELS[symptom]}
                  </span>
                ))}
                {report.waste.map((obs) => (
                  <span
                    key={obs.type}
                    className="rounded-full border border-[var(--line)] bg-[var(--background)] px-2 py-0.5 font-medium"
                  >
                    {WASTE_LABELS[obs.type]} ×{obs.count}
                  </span>
                ))}
              </div>

              {report.notes && <p className="mt-2 text-xs text-[var(--mute)]">« {report.notes} »</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
