import type { MetadataRoute } from 'next';
import { listSpots } from '@/lib/data';
import { siteUrl } from '@/lib/site';

const STATIC_PATHS = ['', '/session/new', '/session/history', '/dashboard', '/collection', '/equipement'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const spots = await listSpots();
  return [
    ...STATIC_PATHS.map((path) => ({ url: `${base}${path}` })),
    ...spots.map((spot) => ({ url: `${base}/spots/${spot.id}` })),
  ];
}
