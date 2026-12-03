import { generateMockSessions } from '../mocks/sessions';
import type { AuditDecision, SessionFilter, SurfSession } from '../types';
import type { Repository } from './repository';

export interface Store {
  sessions: SurfSession[];
  decisions: AuditDecision[];
}

export function createStore(seed = true): Store {
  return { sessions: seed ? generateMockSessions() : [], decisions: [] };
}

/** Dépôt en mémoire : perdu au redémarrage du processus. */
export function createMemoryRepository(store: Store = createStore()): Repository {
  return {
    async listSessions(filter: SessionFilter = {}) {
      return store.sessions.filter((s) => !filter.spotId || s.spotId === filter.spotId);
    },
    async insertSession(session) {
      store.sessions.unshift(session);
    },
    async listDecisions(spotId) {
      return spotId ? store.decisions.filter((d) => d.spotId === spotId) : [...store.decisions];
    },
    async insertDecision(decision) {
      store.decisions.unshift(decision);
    },
  };
}
