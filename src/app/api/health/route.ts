import { askGemini } from '@/lib/ai';
import { listSessions } from '@/lib/data';
import { healthReport, probeAi, probeStorage } from '@/lib/health';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Sonde de santé. `?deep=1` interroge aussi le stockage et le modèle Gemini. */
export async function GET(request: Request) {
  const report = healthReport();
  const deep = new URL(request.url).searchParams.get('deep') === '1';
  if (!deep) return Response.json(report, { headers: NO_STORE });
  const [storageProbe, aiProbe] = await Promise.all([
    probeStorage(async () => (await listSessions()).length),
    report.ai === 'gemini' ? probeAi(() => askGemini('Réponds uniquement : OK', { timeoutMs: 6000 })) : null,
  ]);
  return Response.json(
    { ...report, storageProbe, aiProbe },
    { status: storageProbe.reachable ? 200 : 503, headers: NO_STORE },
  );
}
