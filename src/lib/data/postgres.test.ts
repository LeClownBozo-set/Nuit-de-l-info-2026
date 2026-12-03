import { describe, expect, it, vi } from 'vitest';
import { buildSessionInsert, buildSessionSelect, createPostgresRepository, neonClient, rowToSession } from './postgres';
import { createFakeSql, makeSession } from './test-utils';

describe('dépôt postgres', () => {
  it('crée les tables une seule fois et n’amorce qu’une table vide', async () => {
    const sql = createFakeSql();
    const seed = vi.fn(() => [makeSession()]);
    const repo = createPostgresRepository(sql, seed);
    await Promise.all([repo.listSessions(), repo.listDecisions()]);
    await repo.listSessions();
    expect(sql.log.filter((q) => q.startsWith('CREATE TABLE'))).toHaveLength(2);
    expect(seed).toHaveBeenCalledTimes(1);

    const again = createPostgresRepository(sql, seed);
    expect(await again.listSessions()).toHaveLength(1);
    expect(seed).toHaveBeenCalledTimes(1);
  });

  it('réessaie l’initialisation après un échec', async () => {
    const sql = createFakeSql();
    const query = vi.spyOn(sql, 'query').mockRejectedValueOnce(new Error('réseau'));
    const repo = createPostgresRepository(sql, () => []);
    await expect(repo.listSessions()).rejects.toThrow('réseau');
    expect(await repo.listSessions()).toEqual([]);
    expect(query).toHaveBeenCalled();
  });

  it('pousse spot, pratique et période en SQL paramétré avec projection explicite', () => {
    const q = buildSessionSelect({ spotId: 'x', practice: 'surf', from: '2026-01-01', to: '2026-02-01', city: 'ignorée' });
    expect(q.text).not.toContain('SELECT *');
    expect(q.text).toContain('SELECT id, spot_id,');
    expect(q.text).toContain('WHERE spot_id = $1 AND practice = $2 AND date >= $3 AND date <= $4');
    expect(q.params).toEqual(['x', 'surf', '2026-01-01', '2026-02-01']);
    expect(buildSessionSelect().text).not.toContain('WHERE');
  });

  it('projette explicitement les colonnes de audit_decisions sans SELECT *', async () => {
    const sql = createFakeSql();
    const repo = createPostgresRepository(sql, () => []);
    await repo.listDecisions('hossegor-la-graviere');
    const selectDecisions = sql.log.find((q) => q.includes('FROM audit_decisions'));
    expect(selectDecisions).toBeDefined();
    expect(selectDecisions).not.toContain('SELECT *');
    expect(selectDecisions).toContain('SELECT id, spot_id, anomaly, session_ids, choice, reason, at');
  });

  it('n’interpole jamais les valeurs dans le texte SQL', () => {
    const evil = makeSession({ waterman: "'; DROP TABLE sessions; --" });
    const q = buildSessionInsert([evil, makeSession({ id: 's-2' })]);
    expect(q.text).not.toContain('DROP');
    expect(q.params).toHaveLength(30);
    expect(q.text).toContain('$16');
    expect(q.text).toContain('$9::jsonb');
  });

  it('accepte du JSONB déjà décodé par le driver', () => {
    const s = makeSession();
    const row = {
      id: s.id,
      spot_id: s.spotId,
      waterman: s.waterman,
      practice: s.practice,
      date: s.date,
      start_time: s.startTime,
      end_time: s.endTime,
      duration_min: s.durationMin,
      crowd: s.crowd,
      products: s.products,
      waste: s.waste,
      symptoms: s.symptoms,
      notes: null,
      source: s.source,
      created_at: s.createdAt,
    };
    expect(rowToSession(row)).toEqual(s);
  });

  it('construit un client Neon sans se connecter', () => {
    expect(typeof neonClient('postgresql://u:p@localhost/db').query).toBe('function');
  });
});
