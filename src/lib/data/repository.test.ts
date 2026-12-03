import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryRepository, createStore } from './memory';
import { createPostgresRepository } from './postgres';
import type { Repository } from './repository';
import { createFakeSql, makeDecision, makeSession } from './test-utils';

const implementations: [string, (seed: boolean) => Repository][] = [
  ['mémoire', (seed) => createMemoryRepository(createStore(seed))],
  ['postgres (faux client)', (seed) => createPostgresRepository(createFakeSql(), seed ? undefined : () => [])],
];

describe.each(implementations)('contrat Repository : %s', (_, create) => {
  let repo: Repository;
  beforeEach(() => {
    repo = create(false);
  });

  it('démarre vide sans amorçage', async () => {
    expect(await repo.listSessions()).toEqual([]);
    expect(await repo.listDecisions()).toEqual([]);
  });

  it('amorce avec les 60 sessions de démo', async () => {
    expect(await create(true).listSessions()).toHaveLength(60);
  });

  it('relit une session à l’identique, notes comprises', async () => {
    const s = makeSession({ notes: 'eau trouble' });
    await repo.insertSession(s);
    expect(await repo.listSessions()).toEqual([s]);
  });

  it('omet notes quand elles sont absentes', async () => {
    await repo.insertSession(makeSession());
    const [s] = await repo.listSessions();
    expect('notes' in s).toBe(false);
  });

  it('renvoie la plus récente en premier', async () => {
    await repo.insertSession(makeSession({ id: 'a', createdAt: '2026-12-01T00:00:00.000Z' }));
    await repo.insertSession(makeSession({ id: 'b', createdAt: '2026-12-02T00:00:00.000Z' }));
    expect((await repo.listSessions()).map((s) => s.id)).toEqual(['b', 'a']);
  });

  it('filtre au moins par spot', async () => {
    await repo.insertSession(makeSession({ id: 'a' }));
    await repo.insertSession(makeSession({ id: 'b', spotId: 'lacanau-nord' }));
    expect((await repo.listSessions({ spotId: 'lacanau-nord' })).map((s) => s.id)).toEqual(['b']);
  });

  it('enregistre et filtre les décisions d’audit', async () => {
    const d = makeDecision();
    await repo.insertDecision(d);
    await repo.insertDecision(makeDecision({ id: 'd-2', spotId: 'autre', at: '2026-12-04T00:00:00.000Z' }));
    expect(await repo.listDecisions('hossegor-la-graviere')).toEqual([d]);
    expect((await repo.listDecisions()).map((x) => x.id)).toEqual(['d-2', 'd-1']);
  });
});
