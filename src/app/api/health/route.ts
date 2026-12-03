import { listSessions } from '@/lib/data';
import { healthReport, probeStorage } from '@/lib/health';

export const dynamic = 'force-dynamic';

/** Sonde de santé. `?deep=1` interroge aussi le stockage (base Postgres ou mémoire). */
export async function GET(request: Request) {
  const report = healthReport();
  const deep = new URL(request.url).searchParams.get('deep') === '1';
  if (!deep) return Response.json(report, { headers: { 'Cache-Control': 'no-store' } });
  const storageProbe = await probeStorage(async () => (await listSessions()).length);
  return Response.json(
    { ...report, storageProbe },
    { status: storageProbe.reachable ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
