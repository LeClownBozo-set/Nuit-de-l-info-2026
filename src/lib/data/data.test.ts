import { beforeEach, describe, expect, it } from 'vitest';
import type { SurfSessionInput } from '../types';
import {
  addAuditDecision,
  createSession,
  exportSessions,
  getConditions,
  getSpot,
  getSpotStats,
  listAuditDecisions,
  listSessions,
  listSpots,
  matchesFilter,
} from './index';
import { escapeCsv, toCsvRows } from './csv';
import { getStore, resetStore } from './store';

const input: SurfSessionInput = {
  spotId: 'hossegor-la-graviere',
  waterman: 'Test',
  practice: 'surf',
  date: '2026-12-03',
  startTime: '10:00',
  endTime: '11:30',
  durationMin: 90,
  crowd: { bathers: 20, practitioners: 12, fishingBoats: 2, leisureBoats: 0, sailBoats: 1 },
  products: ['creme-solaire'],
  waste: [{ type: 'plastique', count: 3 }],
  symptoms: [],
};

describe('couche de données', () => {
  beforeEach(() => {
    resetStore(true);
  });

  it('liste les 8 spots et en retrouve un par id', async () => {
    const spots = await listSpots();
    expect(spots).toHaveLength(8);
    expect((await getSpot('hossegor-la-graviere'))?.city).toBe('Hossegor');
    expect(await getSpot('inconnu')).toBeUndefined();
  });

  it('amorce le store avec 60 sessions de démo déterministes', () => {
    const a = getStore().sessions.map((s) => s.id);
    resetStore(true);
    expect(getStore().sessions.map((s) => s.id)).toEqual(a);
    expect(a).toHaveLength(60);
  });

  it('crée une session avec id, source et date de création', async () => {
    const s = await createSession(input, 'mcp');
    expect(s.id).toMatch(/^s-/);
    expect(s.source).toBe('mcp');
    expect((await listSessions({ waterman: 'test' }))[0].id).toBe(s.id);
  });

  it('filtre par spot, ville, pratique et période', async () => {
    resetStore(false);
    await createSession(input);
    await createSession({ ...input, spotId: 'lacanau-nord', practice: 'paddle', date: '2026-11-01' });
    expect(await listSessions({ city: 'lacanau' })).toHaveLength(1);
    expect(await listSessions({ practice: 'surf' })).toHaveLength(1);
    expect(await listSessions({ from: '2026-11-15' })).toHaveLength(1);
    expect(await listSessions({ to: '2026-11-15' })).toHaveLength(1);
    expect(await listSessions({ spotId: 'hossegor-la-graviere' })).toHaveLength(1);
  });

  it('matchesFilter rejette une ville inconnue', async () => {
    const s = await createSession(input);
    expect(matchesFilter(s, { city: 'Paris' })).toBe(false);
  });

  it('renvoie des conditions pour un spot connu seulement', async () => {
    const c = await getConditions('hossegor-la-graviere');
    expect(c?.spotId).toBe('hossegor-la-graviere');
    expect(c?.waveHeightM).toBeGreaterThan(0);
    expect(await getConditions('inconnu')).toBeUndefined();
  });

  it('calcule les stats avec provenance', async () => {
    const stats = await getSpotStats('hossegor-la-graviere');
    expect(stats.provenance.sessionIds.length).toBeLessThanOrEqual(stats.sessionsCount);
    expect(stats.provenance.rule.length).toBeGreaterThan(10);
  });

  it('exporte en CSV et en JSON', async () => {
    resetStore(false);
    await createSession(input);
    const csv = await exportSessions({}, 'csv');
    expect(csv.split('\n')).toHaveLength(2);
    expect(csv).toContain('plastique:3');
    const json = JSON.parse(await exportSessions({}, 'json'));
    expect(json[0].waterman).toBe('Test');
  });

  it('enregistre et filtre les décisions d’audit', async () => {
    await addAuditDecision({
      spotId: 'hossegor-la-graviere',
      anomaly: 'duplicate',
      sessionIds: ['a', 'b'],
      choice: 'accept',
      reason: 'doublon évident',
    });
    expect(await listAuditDecisions('hossegor-la-graviere')).toHaveLength(1);
    expect(await listAuditDecisions('autre')).toHaveLength(0);
    expect(await listAuditDecisions()).toHaveLength(1);
  });
});

describe('csv', () => {
  it('échappe les virgules et guillemets', () => {
    expect(escapeCsv('a,b')).toBe('"a,b"');
    expect(escapeCsv('dit "non"')).toBe('"dit ""non"""');
    expect(escapeCsv(42)).toBe('42');
  });

  it('neutralise les cellules qu’un tableur exécuterait comme une formule', () => {
    expect(escapeCsv('=HYPERLINK("http://x","clic")')).toBe(`"'=HYPERLINK(""http://x"",""clic"")"`);
    expect(escapeCsv('+33 6 00')).toBe("'+33 6 00");
    expect(escapeCsv('-2+3')).toBe("'-2+3");
    expect(escapeCsv('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(escapeCsv(-3)).toBe('-3');
    expect(escapeCsv('vagues 1m50')).toBe('vagues 1m50');
  });

  it('met entre guillemets une cellule avec retour chariot', () => {
    expect(escapeCsv('a\rb')).toBe('"a\rb"');
  });

  it('produit un en-tête même sans session', () => {
    expect(toCsvRows([])).toHaveLength(1);
  });
});

describe('matchesFilter', () => {
  const s = { ...input, id: 'x', source: 'form' as const, createdAt: '2026-12-03T12:00:00.000Z' };

  it('accepte un filtre vide et la ville sans tenir compte de la casse', () => {
    expect(matchesFilter(s, {})).toBe(true);
    expect(matchesFilter(s, { city: 'HOSSEGOR', waterman: 'TEST' })).toBe(true);
  });

  it('rejette un spot inconnu de la liste quand une ville est demandée', () => {
    expect(matchesFilter({ ...s, spotId: 'inconnu' }, { city: 'Hossegor' })).toBe(false);
  });

  it('rejette chaque critère non satisfait', () => {
    expect(matchesFilter(s, { spotId: 'autre' })).toBe(false);
    expect(matchesFilter(s, { waterman: 'autre' })).toBe(false);
    expect(matchesFilter(s, { practice: 'paddle' })).toBe(false);
    expect(matchesFilter(s, { from: '2026-12-04' })).toBe(false);
    expect(matchesFilter(s, { to: '2026-12-02' })).toBe(false);
  });
});
