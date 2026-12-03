import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMemoryRepository, createStore } from '@/lib/data/memory';
import { setRepository } from '@/lib/data/store';
import { DEFAULT_RATE_LIMIT, resetMcpSecurityStateForTests } from '@/lib/mcp/security';
import { POST } from './route';

function rpcRequest(method: string, params: Record<string, unknown> = {}, id = 1, token?: string): Request {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    'x-forwarded-for': '198.51.100.10',
  };
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }
  return new Request('https://line-up.test/api/mcp', {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
}

async function readRpcJson(response: Response): Promise<Record<string, unknown>> {
  const contentType = response.headers.get('content-type') ?? '';
  const raw = await response.text();
  if (contentType.includes('text/event-stream')) {
    const dataLine = raw
      .split('\n')
      .find((line) => line.startsWith('data: '))
      ?.slice('data: '.length);
    return JSON.parse(dataLine ?? '{}') as Record<string, unknown>;
  }
  return JSON.parse(raw) as Record<string, unknown>;
}

describe('POST /api/mcp', () => {
  const originalKey = process.env.MCP_API_KEY;

  beforeEach(() => {
    setRepository(createMemoryRepository(createStore(false)));
    resetMcpSecurityStateForTests();
    process.env.MCP_API_KEY = 'secret-test-mcp-key';
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.MCP_API_KEY;
    } else {
      process.env.MCP_API_KEY = originalKey;
    }
  });

  it('répond à tools/list et permet les lectures publiques sans jeton', async () => {
    const listRes = await POST(rpcRequest('tools/list'));
    expect(listRes.status).toBe(200);
    const listBody = await readRpcJson(listRes);
    const result = listBody.result as { tools: { name: string }[] };
    expect(result.tools.map((t) => t.name)).toEqual(
      expect.arrayContaining([
        'list_spots',
        'get_spot_conditions',
        'log_surf_session',
        'export_surfrider_report',
        'where_should_i_surf',
      ]),
    );

    const callRes = await POST(rpcRequest('tools/call', { name: 'list_spots', arguments: {} }, 2));
    expect(callRes.status).toBe(200);
    const callBody = await readRpcJson(callRes);
    const toolResult = callBody.result as { content: { text: string }[] };
    const parsed = JSON.parse(toolResult.content[0].text) as { count: number };
    expect(parsed.count).toBe(8);
  });

  it('refuse un mauvais jeton Bearer avec HTTP 401 et bloque log_surf_session anonyme', async () => {
    const badAuth = await POST(rpcRequest('tools/list', {}, 1, 'mauvais-jeton'));
    expect(badAuth.status).toBe(401);

    const anonWrite = await POST(
      rpcRequest('tools/call', { name: 'log_surf_session', arguments: { spot: 'Hossegor', durationMin: 60 } }, 2),
    );
    expect(anonWrite.status).toBe(200);
    const body = await readRpcJson(anonWrite);
    const toolResult = body.result as { isError?: boolean; content: { text: string }[] };
    expect(toolResult.isError).toBe(true);
    expect(toolResult.content[0].text).toContain('Authentification Bearer');
  });

  it('enregistre une session en 2 temps via HTTP avec Bearer MCP_API_KEY', async () => {
    const token = process.env.MCP_API_KEY;
    const step1Res = await POST(
      rpcRequest(
        'tools/call',
        {
          name: 'log_surf_session',
          arguments: { spot: 'Hossegor', waterman: 'Nina', durationMin: 90, products: ['creme-solaire'] },
        },
        1,
        token,
      ),
    );
    expect(step1Res.status).toBe(200);
    const step1 = await readRpcJson(step1Res);
    const preview = JSON.parse((step1.result as { content: { text: string }[] }).content[0].text) as {
      status: string;
      confirmToken: string;
    };
    expect(preview.status).toBe('confirmation_required');

    const step2Res = await POST(
      rpcRequest(
        'tools/call',
        {
          name: 'log_surf_session',
          arguments: {
            spot: 'Hossegor',
            waterman: 'Nina',
            durationMin: 90,
            products: ['creme-solaire'],
            confirm: true,
            confirmToken: preview.confirmToken,
          },
        },
        2,
        token,
      ),
    );
    expect(step2Res.status).toBe(200);
    const step2 = await readRpcJson(step2Res);
    const saved = JSON.parse((step2.result as { content: { text: string }[] }).content[0].text) as {
      status: string;
      source: string;
    };
    expect(saved.status).toBe('saved');
    expect(saved.source).toBe('mcp');
  });

  it('renvoie 429 quand la limite de débit est dépassée', async () => {
    for (let i = 0; i < DEFAULT_RATE_LIMIT; i += 1) {
      const ok = await POST(rpcRequest('tools/list', {}, i + 1));
      expect(ok.status).toBe(200);
    }
    const throttled = await POST(rpcRequest('tools/list', {}, DEFAULT_RATE_LIMIT + 1));
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get('retry-after')).toBeTruthy();
  });
});
