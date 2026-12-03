import { healthReport } from '@/lib/health';

export const dynamic = 'force-dynamic';

/** Sonde de santé : utilisée par le smoke test du déploiement. */
export function GET() {
  return Response.json(healthReport(), { headers: { 'Cache-Control': 'no-store' } });
}
