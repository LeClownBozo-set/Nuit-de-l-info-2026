import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryRepository } from './memory';
import { createDefaultRepository, getRepository, resetStore, setRepository } from './store';

describe('sélection du stockage', () => {
  afterEach(() => {
    resetStore(true);
  });

  it('utilise la mémoire sans DATABASE_URL', async () => {
    expect(await createDefaultRepository('').listSessions()).toHaveLength(60);
  });

  it('utilise Postgres avec DATABASE_URL, sans appel réseau à la création', () => {
    const repo = createDefaultRepository('postgresql://u:p@localhost/db');
    expect(Object.keys(repo).sort()).toEqual(['insertDecision', 'insertSession', 'listDecisions', 'listSessions']);
  });

  it('permet d’injecter un dépôt et de revenir à la mémoire', async () => {
    const injected = createMemoryRepository({ sessions: [], decisions: [] });
    setRepository(injected);
    expect(getRepository()).toBe(injected);
    resetStore(false);
    expect(getRepository()).not.toBe(injected);
    expect(await getRepository().listSessions()).toEqual([]);
  });
});
