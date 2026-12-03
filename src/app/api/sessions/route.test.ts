import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '@/lib/data/store';
import type { SurfSessionInput } from '@/lib/types';
import { GET, POST } from './route';

function makeValidPayload(overrides: Partial<SurfSessionInput> = {}): SurfSessionInput {
  return {
    spotId: 'hossegor-la-graviere',
    waterman: 'Camille',
    practice: 'surf',
    date: '2026-12-03',
    startTime: '09:00',
    endTime: '10:30',
    durationMin: 90,
    crowd: {
      bathers: 8,
      practitioners: 14,
      fishingBoats: 1,
      leisureBoats: 0,
      sailBoats: 2,
    },
    products: ['creme-solaire'],
    waste: [{ type: 'plastique', count: 2 }],
    symptoms: [],
    notes: 'Belle houle propre.',
    ...overrides,
  };
}

function makePostRequest(body: unknown): Request {
  return new Request('http://localhost:3000/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/sessions', () => {
  beforeEach(() => {
    resetStore(false);
  });

  it('enregistre une session valide avec source=form et retourne le cumul mensuel', async () => {
    const res1 = await POST(makePostRequest(makeValidPayload({ durationMin: 90 })));
    expect(res1.status).toBe(201);
    expect(res1.headers.get('Cache-Control')).toBe('no-store');
    const json1 = await res1.json();
    expect(json1.session.id).toMatch(/^s-/);
    expect(json1.session.source).toBe('form');
    expect(json1.session.waterman).toBe('Camille');
    expect(json1.monthlyExposureMin).toBe(90);
    expect(json1.monthlySessionsCount).toBe(1);

    const res2 = await POST(
      makePostRequest(
        makeValidPayload({
          date: '2026-12-04',
          startTime: '14:00',
          endTime: '15:00',
          durationMin: 60,
        }),
      ),
    );
    expect(res2.status).toBe(201);
    const json2 = await res2.json();
    expect(json2.monthlyExposureMin).toBe(150);
    expect(json2.monthlySessionsCount).toBe(2);
  });

  it('renvoie 400 si le JSON est mal formé', async () => {
    const res = await POST(makePostRequest('{json invalide'));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain('JSON');
  });

  it('renvoie 400 avec le détail des erreurs Zod en cas de données invalides', async () => {
    const res = await POST(
      makePostRequest(
        makeValidPayload({
          startTime: '12:00',
          endTime: '11:00',
          crowd: { bathers: 9999, practitioners: 5, fishingBoats: 0, leisureBoats: 0, sailBoats: 0 },
        }),
      ),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeTruthy();
    expect(Array.isArray(body.details)).toBe(true);
    expect(body.details.some((d: { field: string }) => d.field === 'crowd.bathers')).toBe(true);
  });

  it('renvoie 400 si le spotId ne correspond à aucun spot connu', async () => {
    const res = await POST(makePostRequest(makeValidPayload({ spotId: 'spot-inexistant' })));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.details[0]?.field).toBe('spotId');
  });
});

describe('GET /api/sessions', () => {
  beforeEach(async () => {
    resetStore(false);
    await POST(makePostRequest(makeValidPayload({ waterman: 'Camille', spotId: 'hossegor-la-graviere' })));
    await POST(
      makePostRequest(
        makeValidPayload({
          waterman: 'Léo',
          spotId: 'biarritz-cote-des-basques',
          practice: 'bodyboard',
          date: '2026-11-15',
        }),
      ),
    );
  });

  it('retourne toutes les sessions ou filtre par waterman, spot, pratique et période', async () => {
    const allRes = await GET(new Request('http://localhost:3000/api/sessions'));
    expect(allRes.status).toBe(200);
    const allJson = await allRes.json();
    expect(allJson.count).toBe(2);

    const byWaterman = await GET(new Request('http://localhost:3000/api/sessions?waterman=camille'));
    const byWatermanJson = await byWaterman.json();
    expect(byWatermanJson.count).toBe(1);
    expect(byWatermanJson.sessions[0].waterman).toBe('Camille');

    const byPractice = await GET(
      new Request('http://localhost:3000/api/sessions?practice=bodyboard&from=2026-11-01&to=2026-11-30'),
    );
    const byPracticeJson = await byPractice.json();
    expect(byPracticeJson.count).toBe(1);
    expect(byPracticeJson.sessions[0].spotId).toBe('biarritz-cote-des-basques');
  });

  it('renvoie 400 pour une pratique ou une date de filtre invalide', async () => {
    const badPractice = await GET(new Request('http://localhost:3000/api/sessions?practice=ski'));
    expect(badPractice.status).toBe(400);

    const badFrom = await GET(new Request('http://localhost:3000/api/sessions?from=2026-02-30'));
    expect(badFrom.status).toBe(400);

    const badTo = await GET(new Request('http://localhost:3000/api/sessions?to=pas-une-date'));
    expect(badTo.status).toBe(400);
  });
});
