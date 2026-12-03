/** Formats d'affichage partagés par le tableau de bord et le panneau de vérification (fuseau de Paris). */

const DATE_TIME = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' });
const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' });

export function formatDateTime(iso: string | null): string {
  return iso ? DATE_TIME.format(new Date(iso)) : 'inconnue';
}

/** Date de calendrier YYYY-MM-DD, sans décalage de fuseau. */
export function formatDay(day: string): string {
  return DATE.format(new Date(`${day}T00:00:00Z`));
}

const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Mois YYYY-MM : « nov. 2026 ». */
export function formatMonth(month: string): string {
  return MONTH.format(new Date(`${month}-01T00:00:00Z`));
}

/** Points avec signe et virgule décimale : −12,5 ou +3. */
export function formatPoints(points: number): string {
  let sign = '';
  if (points > 0) sign = '+';
  else if (points < 0) sign = '−';
  return `${sign}${Math.abs(points).toLocaleString('fr-FR')}`;
}

export function formatScore(score: number | null): string {
  return score === null ? 'Données insuffisantes' : `${score}/100`;
}
