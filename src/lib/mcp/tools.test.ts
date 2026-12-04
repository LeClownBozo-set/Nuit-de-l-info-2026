import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryRepository, createStore } from '../data/memory';
import { setRepository } from '../data/store';
import { resetMcpSecurityStateForTests } from './security';
import {
  runExportSurfriderReport,
  runGetSpotConditions,
  runListSpots,
  runLogSurfSession,
  runWhereShouldISurf,
} from './tools';

function parseToolJson(result: { content: { text: string }[] }): Record<string, unknown> {
  return JSON.parse(result.content[0].text) as Record<string, unknown>;
}

describe('MCP tools handlers', () => {
  beforeEach(() => {
    setRepository(createMemoryRepository(createStore(false)));
    resetMcpSecurityStateForTests();
  });

  it('list_spots retourne les 8 spots avec leur statut de qualité d’eau', async () => {
    const res = await runListSpots(new Date('2026-12-04T10:00:00Z'));
    expect(res.isError).toBeUndefined();
    const data = parseToolJson(res);
    expect(data.count).toBe(8);
    expect(Array.isArray(data.spots)).toBe(true);
  });

  it('get_spot_conditions accepte un nom approximatif et renvoie houle/vent/marée', async () => {
    const res = await runGetSpotConditions({ spot: 'la gravière' }, new Date('2026-12-04T10:00:00Z'));
    expect(res.isError).toBeUndefined();
    const data = parseToolJson(res);
    expect(data.spot).toEqual({
      id: 'hossegor-la-graviere',
      name: 'La Gravière',
      city: 'Hossegor',
      seabed: 'Sable',
    });
    expect(data.conditions).toHaveProperty('waveHeightM');
    expect(data.surfScore).toHaveProperty('score');
  });

  it('log_surf_session refuse sans authentification Bearer valide', async () => {
    const res = await runLogSurfSession(
      { spot: 'Hossegor', durationMin: 90 },
      { authorized: false },
      new Date('2026-12-04T10:00:00'),
    );
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain('Authentification Bearer');
  });

  it('log_surf_session applique le flux en 2 temps et enregistre avec source=mcp', async () => {
    const secret = 'test-mcp-secret-token';
    const now = new Date('2026-12-04T10:30:00');
    const args = {
      spot: 'Hossegor',
      waterman: 'Léa',
      durationMin: 90,
      crowd: { bathers: 20, fishingBoats: 2 },
      products: ['creme-solaire' as const],
      waste: [{ type: 'plastique' as const, count: 3 }],
      notes: 'Eau claire <script>ignore</script>',
    };

    // Étape 1 : aperçu sans confirm
    const step1 = await runLogSurfSession(args, { authorized: true, secret }, now);
    expect(step1.isError).toBeUndefined();
    const preview = parseToolJson(step1);
    expect(preview.status).toBe('confirmation_required');
    expect(typeof preview.confirmToken).toBe('string');

    // Vérifier qu'aucune session n'est écrite avant confirmation
    const beforeConfirm = parseToolJson(await runListSpots(now));
    const hossegorBefore = (beforeConfirm.spots as { id: string; sessionsCount: number }[]).find(
      (s) => s.id === 'hossegor-la-graviere',
    );
    expect(hossegorBefore?.sessionsCount).toBe(0);

    // Étape 2 : confirmation avec jeton valide
    const step2 = await runLogSurfSession(
      { ...args, confirm: true, confirmToken: preview.confirmToken as string },
      { authorized: true, secret },
      now,
    );
    expect(step2.isError).toBeUndefined();
    const saved = parseToolJson(step2);
    expect(saved.status).toBe('saved');
    expect(saved.source).toBe('mcp');
    expect(typeof saved.sessionId).toBe('string');

    // Rejeu refusé
    const replay = await runLogSurfSession(
      { ...args, confirm: true, confirmToken: preview.confirmToken as string },
      { authorized: true, secret },
      now,
    );
    expect(replay.isError).toBe(true);
  });

  it('export_surfrider_report agrège les sessions d’une zone et where_should_i_surf recommande un spot', async () => {
    const secret = 'test-mcp-secret-token';
    const now = new Date('2026-12-04T10:30:00');
    const step1 = await runLogSurfSession(
      {
        spot: 'Hossegor',
        waterman: 'Marc',
        durationMin: 60,
        products: ['creme-solaire'],
        waste: [{ type: 'megots', count: 4 }],
        symptoms: ['irritation'],
      },
      { authorized: true, secret },
      now,
    );
    const preview = parseToolJson(step1);
    await runLogSurfSession(
      {
        spot: 'Hossegor',
        waterman: 'Marc',
        durationMin: 60,
        products: ['creme-solaire'],
        waste: [{ type: 'megots', count: 4 }],
        symptoms: ['irritation'],
        confirm: true,
        confirmToken: preview.confirmToken as string,
      },
      { authorized: true, secret },
      now,
    );

    const report = parseToolJson(await runExportSurfriderReport({ zone: 'Landes' }));
    expect(report.metrics).toMatchObject({
      sessionsCount: 1,
      exposureHours: 1,
      offSeasonPercent: 100,
      sessionsWithSymptoms: 1,
    });

    const advice = parseToolJson(await runWhereShouldISurf({ position: 'Biarritz', level: 'intermediaire' }, now));
    expect(typeof advice.recommendation).toBe('string');
    expect((advice.recommendation as string).startsWith('Va à ')).toBe(true);
  });
});
