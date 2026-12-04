/**
 * État de santé de l'application, exposé par GET /api/health.
 * N'expose jamais de secret : seulement la présence des variables, pas leur valeur.
 */

type Env = Record<string, string | undefined>;

export interface HealthReport {
  status: 'ok';
  service: string;
  version: string;
  environment: string;
  storage: 'postgres' | 'memory';
  ai: 'gemini' | 'fallback';
  mcpAuth: 'configured' | 'missing';
  time: string;
}

export function healthReport(env: Env = process.env, now = new Date()): HealthReport {
  return {
    status: 'ok',
    service: 'line-up',
    version: (env.VERCEL_GIT_COMMIT_SHA || env.APP_COMMIT_SHA)?.slice(0, 7) ?? 'local',
    environment: env.VERCEL_ENV ?? env.NODE_ENV ?? 'development',
    storage: env.DATABASE_URL ? 'postgres' : 'memory',
    ai: env.GEMINI_API_KEY ? 'gemini' : 'fallback',
    mcpAuth: env.MCP_API_KEY ? 'configured' : 'missing',
    time: now.toISOString(),
  };
}

export interface StorageProbe {
  reachable: boolean;
  sessions: number | null;
  latencyMs: number;
  error?: string;
}

/** Interroge réellement le stockage. Le message d'erreur est générique : aucune chaîne de connexion n'est renvoyée. */
export async function probeStorage(countSessions: () => Promise<number>, clock: () => number = Date.now): Promise<StorageProbe> {
  const start = clock();
  try {
    const sessions = await countSessions();
    return { reachable: true, sessions, latencyMs: clock() - start };
  } catch {
    return { reachable: false, sessions: null, latencyMs: clock() - start, error: 'storage_unreachable' };
  }
}

export interface AiProbe {
  reachable: boolean;
  latencyMs: number;
}

/** Vérifie que le modèle répond réellement (un seul appel très court). */
export async function probeAi(ask: () => Promise<string | null>, clock: () => number = Date.now): Promise<AiProbe> {
  const start = clock();
  const reply = await ask().catch(() => null);
  return { reachable: Boolean(reply?.trim()), latencyMs: clock() - start };
}
