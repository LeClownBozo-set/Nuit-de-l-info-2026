import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION, SITE_NAME, THEME_COLOR } from '@/lib/site';

/** Manifest PWA : l'appli s'installe sur le téléphone pour un débrief rapide à la sortie de l'eau. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} · Surfrider`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    lang: 'fr',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: THEME_COLOR,
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
    shortcuts: [{ name: 'Débrief de session', url: '/session/new' }],
  };
}
