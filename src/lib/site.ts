/** Informations du site partagées par les métadonnées, le sitemap et l'endpoint de santé. */

export const SITE_NAME = 'Line-up';
export const SITE_DESCRIPTION =
  "Line-up accompagne les surfeur·euse·s avant et après chaque session, et remonte des données utiles à Surfrider Foundation Europe pour une surveillance des eaux toute l'année.";
export const PRODUCTION_URL = 'https://nuit-du-goon-2026.vercel.app';
export const THEME_COLOR = '#0047ab';

type Env = Record<string, string | undefined>;

/** URL publique du site : domaine de production Vercel, sinon URL du déploiement, sinon production. */
export function siteUrl(env: Env = process.env): string {
  const host = env.VERCEL_PROJECT_PRODUCTION_URL ?? env.VERCEL_URL;
  return host ? `https://${host}` : PRODUCTION_URL;
}
