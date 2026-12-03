import type { NextRequest } from 'next/server';
import { listSessions, listSpots } from '@/lib/data';
import { exportChunks, exportFileName, parseExportFormat } from '@/lib/stats/export';
import { parseSessionFilter } from '@/lib/stats/filters';

export const dynamic = 'force-dynamic';

const CONTENT_TYPES = { csv: 'text/csv; charset=utf-8', json: 'application/json; charset=utf-8' } as const;
const encoder = new TextEncoder();

/** Convertit un itérateur de morceaux texte en flux : chaque morceau est produit à la demande (pull). */
function toStream(chunks: Iterator<string>): ReadableStream<Uint8Array> {
  return new ReadableStream({
    pull(controller) {
      const next = chunks.next();
      if (next.done) controller.close();
      else controller.enqueue(encoder.encode(next.value));
    },
  });
}

/**
 * GET /api/export?format=csv|json&city=…&spotId=…&practice=…&from=YYYY-MM-DD&to=YYYY-MM-DD
 * Export des fiches pour Surfrider, en streaming, avec les filtres du tableau de bord.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const format = parseExportFormat(params.get('format') ?? 'csv');
  if (!format) {
    return Response.json({ error: 'Format inconnu : utilisez format=csv ou format=json.' }, { status: 400 });
  }
  const filter = parseSessionFilter(params);
  const [sessions, spots] = await Promise.all([listSessions(filter), listSpots()]);
  const now = new Date();
  const chunks = exportChunks(sessions, spots, format, { generatedAt: now.toISOString(), filter });
  return new Response(toStream(chunks), {
    headers: {
      'Content-Type': CONTENT_TYPES[format],
      'Content-Disposition': `attachment; filename="${exportFileName(format, now)}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
