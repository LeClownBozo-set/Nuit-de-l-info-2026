import { describe, expect, it } from 'vitest';
import type { SurfSession, SurfSessionInput } from '../types';
import { interpretApiResponse, stepForErrorField, submitSessionToApi } from './submit';

const sampleInput: SurfSessionInput = {
  spotId: 'hossegor-la-graviere',
  waterman: 'Maïa',
  practice: 'surf',
  date: '2026-12-03',
  startTime: '10:00',
  endTime: '11:30',
  durationMin: 90,
  crowd: { bathers: 5, practitioners: 10, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
  products: ['creme-solaire'],
  waste: [],
  symptoms: [],
};

const sampleSession: SurfSession = {
  ...sampleInput,
  id: 's-123',
  source: 'form',
  createdAt: '2026-12-03T11:35:00.000Z',
};

describe('stepForErrorField', () => {
  it('oriente chaque champ d’erreur vers la bonne étape du formulaire', () => {
    expect(stepForErrorField('spotId')).toBe(0);
    expect(stepForErrorField('endTime')).toBe(0);
    expect(stepForErrorField('crowd.bathers')).toBe(1);
    expect(stepForErrorField('products')).toBe(2);
    expect(stepForErrorField('waste.0.count')).toBe(3);
    expect(stepForErrorField('symptoms')).toBe(3);
    expect(stepForErrorField('notes')).toBe(3);
  });
});

describe('interpretApiResponse et submitSessionToApi', () => {
  it('interprète une réponse 201 avec cumul mensuel et valeurs par défaut', () => {
    const withMonthly = interpretApiResponse(
      { ok: true, status: 201 },
      { session: sampleSession, monthlyExposureMin: 180, monthlySessionsCount: 2 },
    );
    expect(withMonthly).toEqual({
      ok: true,
      session: sampleSession,
      monthlyExposureMin: 180,
      monthlySessionsCount: 2,
    });

    const fallbackMonthly = interpretApiResponse(
      { ok: true, status: 201 },
      { session: sampleSession },
    );
    expect(fallbackMonthly).toEqual({
      ok: true,
      session: sampleSession,
      monthlyExposureMin: 90,
      monthlySessionsCount: 1,
    });
  });

  it('distingue les erreurs de validation 4xx des erreurs serveur 5xx', () => {
    const valErr = interpretApiResponse(
      { ok: false, status: 400 },
      { error: 'Invalide', details: [{ field: 'waterman', message: 'Requis' }] },
    );
    expect(valErr).toEqual({
      ok: false,
      kind: 'validation',
      message: 'Invalide',
      details: [{ field: 'waterman', message: 'Requis' }],
    });

    const valFallback = interpretApiResponse({ ok: false, status: 422 }, null);
    expect(valFallback.ok).toBe(false);
    if (!valFallback.ok && valFallback.kind === 'validation') {
      expect(valFallback.details).toEqual([]);
    }

    const serverErr = interpretApiResponse({ ok: false, status: 503 }, null);
    expect(serverErr).toEqual({
      ok: false,
      kind: 'network',
      message: 'Serveur temporairement indisponible.',
    });
  });

  it('gère les succès fetch et les pannes réseau', async () => {
    const okFetch = (async () =>
      new Response(
        JSON.stringify({
          session: sampleSession,
          monthlyExposureMin: 210,
          monthlySessionsCount: 3,
        }),
        { status: 201 },
      )) as typeof fetch;

    const okResult = await submitSessionToApi(sampleInput, okFetch);
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.monthlyExposureMin).toBe(210);
    }

    const failingFetch = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;

    const failResult = await submitSessionToApi(sampleInput, failingFetch);
    expect(failResult).toEqual({
      ok: false,
      kind: 'network',
      message: 'Connexion indisponible.',
    });
  });
});
