import { afterEach, describe, expect, it } from 'vitest';
import { askGemini, askGeminiJson, setAiClient } from './ai';

describe('helper IA', () => {
  afterEach(() => setAiClient(undefined));

  it('renvoie null sans client (pas de clé)', async () => {
    setAiClient(null);
    expect(await askGemini('bonjour')).toBeNull();
  });

  it('renvoie le texte du client', async () => {
    setAiClient({ generate: async (p) => `écho: ${p}` });
    expect(await askGemini('vague')).toBe('écho: vague');
  });

  it('renvoie null si le client échoue', async () => {
    setAiClient({ generate: async () => Promise.reject(new Error('quota')) });
    expect(await askGemini('x')).toBeNull();
  });

  it('renvoie null au-delà du délai', async () => {
    setAiClient({ generate: () => new Promise((r) => setTimeout(() => r('trop tard'), 50)) });
    expect(await askGemini('x', { timeoutMs: 5 })).toBeNull();
  });

  it('parse le JSON et tolère un JSON invalide', async () => {
    setAiClient({ generate: async () => '{"ok":true}' });
    expect(await askGeminiJson<{ ok: boolean }>('x')).toEqual({ ok: true });
    setAiClient({ generate: async () => 'pas du json' });
    expect(await askGeminiJson('x')).toBeNull();
    setAiClient({ generate: async () => null });
    expect(await askGeminiJson('x')).toBeNull();
  });
});
