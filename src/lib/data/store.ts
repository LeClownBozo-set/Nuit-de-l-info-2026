import { generateMockSessions } from '../mocks/sessions';
import type { AuditDecision, SurfSession } from '../types';

/**
 * Stockage des données. Implémentation en mémoire, amorcée avec les sessions de démo.
 * Une implémentation Postgres pourra remplacer celle-ci sans changer src/lib/data/index.ts.
 */
export interface Store {
  sessions: SurfSession[];
  decisions: AuditDecision[];
}

const globalStore = globalThis as unknown as { __surfStore?: Store };

export function createStore(seed = true): Store {
  return { sessions: seed ? generateMockSessions() : [], decisions: [] };
}

export function getStore(): Store {
  globalStore.__surfStore ??= createStore();
  return globalStore.__surfStore;
}

/** Réservé aux tests : repart d'un état propre. */
export function resetStore(seed = true): Store {
  globalStore.__surfStore = createStore(seed);
  return globalStore.__surfStore;
}
