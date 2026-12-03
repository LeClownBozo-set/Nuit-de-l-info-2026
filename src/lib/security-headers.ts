/**
 * En-têtes de sécurité HTTP appliqués à toutes les réponses (next.config.ts).
 * Géolocalisation autorisée pour le site lui-même : le débrief peut proposer le spot le plus proche.
 */
export interface Header {
  key: string;
  value: string;
}

export const SECURITY_HEADERS: Header[] = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self), interest-cohort=()',
  },
];
