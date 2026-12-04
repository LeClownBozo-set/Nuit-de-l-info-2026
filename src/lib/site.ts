/** Informations du site partagées par les métadonnées, le sitemap et l'endpoint de santé. */

export const SITE_NAME = 'Line-up';
export const SITE_DESCRIPTION =
  "Line-up accompagne les surfeur·euse·s avant et après chaque session, et remonte des données utiles à Surfrider Foundation Europe pour une surveillance des eaux toute l'année.";
export const PRODUCTION_URL = 'https://nuitdelinfo-2026.vercel.app';
export const THEME_COLOR = '#0d5b77';

type Env = Record<string, string | undefined>;

/** URL publique du site : le domaine public en production, l'URL du déploiement en preview, sinon le domaine public. */
export function siteUrl(env: Env = process.env): string {
  if (env.VERCEL_ENV === 'preview' && env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return PRODUCTION_URL;
}
