import { Icon, type IconName } from '@/components/icons';
import { getConditions, listSessions, listSpots } from '@/lib/data';
import { PRACTICE_LABELS } from '@/lib/labels';
import { chartData, computeDashboard, headlines } from '@/lib/stats/dashboard';
import { filterToQuery, parseSessionFilter } from '@/lib/stats/filters';
import { qualityHeadline, scoreableSpotIds, spotQualityRows } from '@/lib/stats/spotQuality';
import type { SessionFilter, Spot } from '@/lib/types';
import { RankedBarsChart, StackedMonthsChart } from './charts';
import { Filters } from './Filters';
import { QualityTable } from './QualityTable';

export const metadata = { title: 'Données Surfrider' };
export const dynamic = 'force-dynamic';

/** Palette catégorielle validée (clair / sombre), ordre fixe : 1 bleu, 2 orange, 3 aqua, 4 jaune. */
const CHART_VARS =
  '[--chart-1:#1f6f8b] [--chart-2:#f47230] [--chart-3:#00b894] [--chart-4:#f2a600] dark:[--chart-1:#6fbcd6] dark:[--chart-2:#e76624] dark:[--chart-3:#00a888] dark:[--chart-4:#d28e05]';

function Tile({ icon, label, value, hint }: Readonly<{ icon: IconName; label: string; value: string; hint: string }>) {
  return (
    <div className="rounded-lg border border-[var(--line)] p-4">
      <p className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
        <Icon name={icon} size={18} className="text-[var(--sea)]" />
        {label}
      </p>
      <p className="font-display text-3xl font-extrabold tabular-nums">{value}</p>
      <p className="mt-1 text-sm">{hint}</p>
    </div>
  );
}

function ChartCard({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <section className="rounded-lg border border-[var(--line)] p-4">
      <h2 className="mb-3 text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Le score suit sa propre fenêtre de 30 jours : seuls les filtres de lieu s'appliquent au classement.
 * La météo n'est demandée que pour les spots notables : ailleurs elle ne change pas le résultat.
 */
async function loadQualityRows(spots: Spot[], filter: SessionFilter) {
  const now = new Date();
  const shown = spots.filter((s) => (!filter.spotId || s.id === filter.spotId) && (!filter.city || s.city === filter.city));
  const sessions = await listSessions({ spotId: filter.spotId, city: filter.city });
  const needWeather = scoreableSpotIds(shown, sessions, now);
  const conditions = await Promise.all(needWeather.map(async (id) => [id, (await getConditions(id)) ?? null] as const));
  return spotQualityRows(shown, sessions, new Map(conditions), now);
}

export default async function DashboardPage({ searchParams }: PageProps<'/dashboard'>) {
  const filter = parseSessionFilter(await searchParams);
  const spots = await listSpots();
  const [sessions, qualityRows] = await Promise.all([listSessions(filter), loadQualityRows(spots, filter)]);
  const stats = computeDashboard(sessions);
  const titles = headlines(stats);
  const charts = chartData(stats);
  const query = filterToQuery(filter);
  const exportHref = (format: 'csv' | 'json') => `/api/export?format=${format}${query ? `&${query}` : ''}`;

  return (
    <div className={`space-y-6 ${CHART_VARS}`}>
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold">Données pour Surfrider</h1>
        <p className="max-w-3xl text-[var(--mute)]">
          Fiches post-session des surfeurs, toute l&apos;année. La surveillance officielle des eaux ne couvre que l&apos;été :
          ces données montrent l&apos;exposition réelle des pratiquants le reste du temps.
          {filter.practice && <> Pratique : {PRACTICE_LABELS[filter.practice]}.</>}
        </p>
      </header>

      <Filters filter={filter} spots={spots} />

      <QualityTable title={qualityHeadline(qualityRows)} rows={qualityRows} />

      <div className="flex flex-wrap gap-2">
        <a href={exportHref('csv')} className="rounded-md border border-[var(--sea)] px-3 py-2 font-semibold text-[var(--sea)]" download>
          Exporter en CSV
        </a>
        <a href={exportHref('json')} className="rounded-md border border-[var(--sea)] px-3 py-2 font-semibold text-[var(--sea)]" download>
          Exporter en JSON
        </a>
        <p className="self-center text-sm text-[var(--mute)]">Colonnes alignées sur la fiche papier Surfrider, mêmes filtres.</p>
      </div>

      {stats.sessionsCount === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--line)] p-6">Aucune session ne correspond à ces filtres.</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Tile icon="clock" label="Heures d'exposition cumulées" value={`${stats.exposureHours.toLocaleString('fr-FR')} h`} hint={titles.exposure} />
            <Tile icon="chart" label="Sessions hors saison estivale" value={`${Math.round(stats.offSeasonShare * 100)} %`} hint={titles.offSeason} />
            <Tile
              icon="form"
              label="Sessions déclarées"
              value={stats.sessionsCount.toLocaleString('fr-FR')}
              hint={`${stats.sessionsWithSymptoms.toLocaleString('fr-FR')} avec au moins un symptôme`}
            />
          </div>

          <ChartCard title={titles.symptoms}>
            <StackedMonthsChart data={charts.symptomMonths} series={charts.symptomSeries} />
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer">Voir les données en tableau</summary>
              <table className="mt-2 w-full">
                <thead>
                  <tr className="text-left text-[var(--mute)]">
                    <th scope="col">Mois</th>
                    <th scope="col">Sessions</th>
                    {charts.symptomSeries.map((s) => (
                      <th scope="col" key={s.key}>{s.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {charts.symptomMonths.map((m) => (
                    <tr key={m.month} className="border-t border-[var(--line)] tabular-nums">
                      <th scope="row" className="text-left font-normal">{m.label}</th>
                      <td>{m.sessions}</td>
                      {charts.symptomSeries.map((s) => (
                        <td key={s.key}>{m[s.key]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </ChartCard>

          <div className="grid gap-6 md:grid-cols-2">
            <ChartCard title={titles.products}>
              <RankedBarsChart data={charts.products} unit="sessions" />
            </ChartCard>
            <ChartCard title={titles.waste}>
              <RankedBarsChart data={charts.waste} unit="déchets" />
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
