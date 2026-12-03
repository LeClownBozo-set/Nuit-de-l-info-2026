import { createMemoryRepository, createStore, type Store } from './memory';
import { createPostgresRepository, neonClient } from './postgres';
import type { Repository } from './repository';

export type { Store } from './memory';
export { createStore } from './memory';

/**
 * Sélection du stockage : Postgres si DATABASE_URL est défini, mémoire sinon.
 * L'état vit sur globalThis pour survivre au rechargement à chaud de Next en dev.
 */
const globalStore = globalThis as unknown as { __surfStore?: Store; __surfRepo?: Repository };

export function createDefaultRepository(url = process.env.DATABASE_URL): Repository {
  return url ? createPostgresRepository(neonClient(url)) : createMemoryRepository(getStore());
}

export function getRepository(): Repository {
  globalStore.__surfRepo ??= createDefaultRepository();
  return globalStore.__surfRepo;
}

/** Remplace le dépôt courant (tests). */
export function setRepository(repo: Repository): void {
  globalStore.__surfRepo = repo;
}

/** État du dépôt mémoire. */
export function getStore(): Store {
  globalStore.__surfStore ??= createStore();
  return globalStore.__surfStore;
}

/** Réservé aux tests : repart d'un dépôt mémoire propre. */
export function resetStore(seed = true): Store {
  globalStore.__surfStore = createStore(seed);
  globalStore.__surfRepo = createMemoryRepository(globalStore.__surfStore);
  return globalStore.__surfStore;
}
