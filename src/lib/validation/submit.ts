import type { SurfSession, SurfSessionInput } from '../types';
import type { SessionValidationError } from './session';

export type ApiSubmitResult =
  | {
      ok: true;
      session: SurfSession;
      monthlyExposureMin: number;
      monthlySessionsCount: number;
    }
  | {
      ok: false;
      kind: 'validation';
      message: string;
      details: SessionValidationError[];
    }
  | {
      ok: false;
      kind: 'network';
      message: string;
    };

export interface ApiJsonBody {
  session?: SurfSession;
  monthlyExposureMin?: number;
  monthlySessionsCount?: number;
  error?: string;
  details?: SessionValidationError[];
}

export function interpretApiResponse(
  response: Pick<Response, 'ok' | 'status'>,
  body: ApiJsonBody | null,
): ApiSubmitResult {
  if (response.ok && body?.session) {
    return {
      ok: true,
      session: body.session,
      monthlyExposureMin: body.monthlyExposureMin ?? body.session.durationMin,
      monthlySessionsCount: body.monthlySessionsCount ?? 1,
    };
  }
  if (response.status >= 400 && response.status < 500) {
    return {
      ok: false,
      kind: 'validation',
      message: body?.error ?? 'Certains champs sont invalides.',
      details: Array.isArray(body?.details) ? body.details : [],
    };
  }
  return { ok: false, kind: 'network', message: 'Serveur temporairement indisponible.' };
}

export async function submitSessionToApi(
  payload: SurfSessionInput,
  fetchFn: typeof fetch = fetch,
): Promise<ApiSubmitResult> {
  try {
    const response = await fetchFn('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as ApiJsonBody | null;
    return interpretApiResponse(response, body);
  } catch {
    return { ok: false, kind: 'network', message: 'Connexion indisponible.' };
  }
}

export function stepForErrorField(field: string): number {
  if (field.startsWith('crowd')) return 1;
  if (field.startsWith('products')) return 2;
  if (field.startsWith('waste') || field.startsWith('symptoms') || field === 'notes') return 3;
  return 0;
}
