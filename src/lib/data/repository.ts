import type { AuditDecision, SessionFilter, SurfSession } from '../types';

/**
 * Accès au stockage des fiches et des décisions d'audit.
 * Deux implémentations : mémoire (local, tests) et Postgres (DATABASE_URL défini).
 * Les listes sont renvoyées de la plus récente à la plus ancienne.
 */
export interface Repository {
  /** Peut ne filtrer qu'en partie : l'appelant réapplique matchesFilter. */
  listSessions(filter?: SessionFilter): Promise<SurfSession[]>;
  insertSession(session: SurfSession): Promise<void>;
  listDecisions(spotId?: string): Promise<AuditDecision[]>;
  insertDecision(decision: AuditDecision): Promise<void>;
}
