import { createSession, getSpot, listSessions } from '@/lib/data';
import { PRACTICES, type Practice, type SessionFilter } from '@/lib/types';
import { computeMonthlyExposureMin, filterSessionsByMonth } from '@/lib/validation/exposure';
import { isValidCalendarDate, parseSessionInput } from '@/lib/validation/session';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

function isPractice(value: string): value is Practice {
  return (PRACTICES as readonly string[]).includes(value);
}

function getTrimmedParam(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  if (value === null) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseDateParam(
  params: URLSearchParams,
  key: 'from' | 'to',
): { value?: string } | { error: string } {
  const value = getTrimmedParam(params, key);
  if (!value) return {};
  if (!isValidCalendarDate(value)) {
    return { error: `Paramètre "${key}" invalide (format attendu : AAAA-MM-JJ).` };
  }
  return { value };
}

function parsePracticeParam(
  params: URLSearchParams,
): { value?: Practice } | { error: string } {
  const value = getTrimmedParam(params, 'practice');
  if (!value) return {};
  if (!isPractice(value)) {
    return { error: `Pratique invalide : "${value}".` };
  }
  return { value };
}

function parseQueryFilter(
  params: URLSearchParams,
): { filter: SessionFilter } | { error: string } {
  const practice = parsePracticeParam(params);
  if ('error' in practice) return practice;

  const from = parseDateParam(params, 'from');
  if ('error' in from) return from;

  const to = parseDateParam(params, 'to');
  if ('error' in to) return to;

  return {
    filter: {
      spotId: getTrimmedParam(params, 'spotId'),
      city: getTrimmedParam(params, 'city'),
      waterman: getTrimmedParam(params, 'waterman'),
      practice: practice.value,
      from: from.value,
      to: to.value,
    },
  };
}

export async function GET(request: Request) {
  const parsed = parseQueryFilter(new URL(request.url).searchParams);
  if ('error' in parsed) {
    return Response.json({ error: parsed.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  try {
    const sessions = await listSessions(parsed.filter);
    return Response.json(
      { sessions, count: sessions.length },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return Response.json(
      { error: 'Impossible de récupérer les sessions pour le moment.' },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: 'Corps de requête JSON invalide.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = parseSessionInput(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: 'Les données de la session sont invalides.',
        details: parsed.errors,
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const spot = await getSpot(parsed.data.spotId);
  if (!spot) {
    return Response.json(
      {
        error: 'Le spot sélectionné est introuvable.',
        details: [{ field: 'spotId', message: `Spot inconnu : "${parsed.data.spotId}".` }],
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const session = await createSession(parsed.data, 'form');
    const watermanSessions = await listSessions({ waterman: session.waterman });
    const monthlySessions = filterSessionsByMonth(watermanSessions, session.date);
    const monthlyExposureMin = computeMonthlyExposureMin(watermanSessions, session.date);

    return Response.json(
      {
        session,
        monthlyExposureMin,
        monthlySessionsCount: monthlySessions.length,
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch {
    return Response.json(
      { error: 'Erreur interne lors de l’enregistrement de la session.' },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
