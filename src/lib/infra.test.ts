import { describe, expect, it } from 'vitest';
import { healthReport, probeAi, probeStorage } from './health';
import { SECURITY_HEADERS } from './security-headers';
import { PRODUCTION_URL, siteUrl } from './site';

describe('healthReport', () => {
  const now = new Date('2026-12-03T22:00:00Z');

  it('décrit un environnement local sans configuration', () => {
    expect(healthReport({}, now)).toEqual({
      status: 'ok',
      service: 'line-up',
      version: 'local',
      environment: 'development',
      storage: 'memory',
      ai: 'fallback',
      mcpAuth: 'missing',
      time: '2026-12-03T22:00:00.000Z',
    });
  });

  it('détecte la configuration de production sans exposer les secrets', () => {
    const report = healthReport(
      {
        VERCEL_GIT_COMMIT_SHA: 'abcdef1234567',
        VERCEL_ENV: 'production',
        DATABASE_URL: 'postgres://secret',
        GEMINI_API_KEY: 'secret-gemini',
        MCP_API_KEY: 'secret-mcp',
      },
      now,
    );
    expect(report).toMatchObject({ version: 'abcdef1', environment: 'production', storage: 'postgres', ai: 'gemini', mcpAuth: 'configured' });
    expect(JSON.stringify(report)).not.toContain('secret');
  });

  it('utilise APP_COMMIT_SHA quand Vercel ne fournit pas le commit', () => {
    expect(healthReport({ APP_COMMIT_SHA: '1234567890abc' }, now).version).toBe('1234567');
    expect(healthReport({ VERCEL_GIT_COMMIT_SHA: '', APP_COMMIT_SHA: 'fedcba9876' }, now).version).toBe('fedcba9');
  });

  it('retombe sur NODE_ENV', () => {
    expect(healthReport({ NODE_ENV: 'test' }, now).environment).toBe('test');
  });
});

describe('siteUrl', () => {
  it('utilise le domaine public en production, même si Vercel fournit un autre hôte', () => {
    expect(siteUrl({ VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'ancien.vercel.app' })).toBe(PRODUCTION_URL);
    expect(PRODUCTION_URL).toBe('https://nuitdelinfo-2026.vercel.app');
  });

  it("utilise l'URL du déploiement en preview, et le domaine public par défaut", () => {
    expect(siteUrl({ VERCEL_ENV: 'preview', VERCEL_URL: 'b.vercel.app' })).toBe('https://b.vercel.app');
    expect(siteUrl({ VERCEL_ENV: 'preview' })).toBe(PRODUCTION_URL);
    expect(siteUrl({})).toBe(PRODUCTION_URL);
  });
});

describe('SECURITY_HEADERS', () => {
  const keys = SECURITY_HEADERS.map((h) => h.key);

  it('contient les protections de base', () => {
    expect(keys).toEqual(
      expect.arrayContaining(['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Strict-Transport-Security', 'Permissions-Policy']),
    );
  });

  it("n'a pas de doublon et coupe caméra et micro", () => {
    expect(new Set(keys).size).toBe(keys.length);
    expect(SECURITY_HEADERS.find((h) => h.key === 'Permissions-Policy')?.value).toContain('camera=()');
  });
});

describe('probeStorage', () => {
  it('mesure le nombre de fiches et la latence', async () => {
    let t = 100;
    const probe = await probeStorage(async () => 42, () => (t += 5));
    expect(probe).toEqual({ reachable: true, sessions: 42, latencyMs: 5 });
  });

  it("masque l'erreur réelle du stockage", async () => {
    const probe = await probeStorage(async () => {
      throw new Error('postgres://user:motdepasse@host');
    });
    expect(probe.reachable).toBe(false);
    expect(probe.error).toBe('storage_unreachable');
    expect(JSON.stringify(probe)).not.toContain('motdepasse');
  });
});

describe('probeAi', () => {
  it('considère le modèle joignable quand il répond', async () => {
    let t = 0;
    expect(await probeAi(async () => 'OK', () => (t += 10))).toEqual({ reachable: true, latencyMs: 10 });
  });

  it('considère le modèle injoignable sur réponse vide, null ou erreur', async () => {
    expect((await probeAi(async () => '  ')).reachable).toBe(false);
    expect((await probeAi(async () => null)).reachable).toBe(false);
    expect((await probeAi(() => Promise.reject(new Error('quota')))).reachable).toBe(false);
  });
});
