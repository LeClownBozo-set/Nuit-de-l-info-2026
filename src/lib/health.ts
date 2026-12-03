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
    version: env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
    environment: env.VERCEL_ENV ?? env.NODE_ENV ?? 'development',
    storage: env.DATABASE_URL ? 'postgres' : 'memory',
    ai: env.GEMINI_API_KEY ? 'gemini' : 'fallback',
    mcpAuth: env.MCP_API_KEY ? 'configured' : 'missing',
    time: now.toISOString(),
  };
}
