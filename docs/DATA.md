# Couche de données (`src/lib/data`)

`src/lib/data/index.ts` est la **seule porte d'accès** aux données. Ses fonctions
(`listSpots`, `getSpot`, `getConditions`, `createSession`, `listSessions`,
`matchesFilter`, `getSpotStats`, `exportSessions`, `addAuditDecision`,
`listAuditDecisions`) ne changent pas selon le stockage utilisé.

## Deux stockages derrière une interface `Repository`

| Fichier | Rôle |
|---|---|
| `repository.ts` | Interface asynchrone : `listSessions`, `insertSession`, `listDecisions`, `insertDecision` |
| `memory.ts` | Stockage en mémoire, amorcé avec les 60 sessions de démo (`generateMockSessions`) |
| `postgres.ts` | Stockage Postgres via `@neondatabase/serverless` |
| `store.ts` | Sélection : `DATABASE_URL` défini → Postgres, sinon mémoire. `setRepository` et `resetStore` pour les tests |

Les spots restent statiques (`src/lib/mocks/spots.ts`) et les conditions viennent
d'Open-Meteo : seules les fiches et les décisions d'audit sont persistées.

## Sans base (local, tests, CI)

Sans `DATABASE_URL`, tout reste en mémoire, amorcé avec les sessions de démo.
C'est le comportement de `npm run dev`, `npm test` et `npm run build`. Les fiches
saisies sont perdues au redémarrage du serveur et, sur Vercel, entre deux
invocations serverless : il faut une base pour la démo publique.

## Schéma Postgres

Créé automatiquement au premier appel (`CREATE TABLE IF NOT EXISTS`, idempotent),
puis la table `sessions` est amorcée avec les sessions de démo si elle est vide.

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL,
  waterman TEXT NOT NULL,
  practice TEXT NOT NULL,
  date TEXT NOT NULL,          -- YYYY-MM-DD (comparaison lexicographique = chronologique)
  start_time TEXT NOT NULL,    -- HH:mm
  end_time TEXT NOT NULL,      -- HH:mm
  duration_min INTEGER NOT NULL,
  crowd JSONB NOT NULL,        -- { bathers, practitioners, fishingBoats, leisureBoats, sailBoats }
  products JSONB NOT NULL,     -- Product[]
  waste JSONB NOT NULL,        -- { type, count }[]
  symptoms JSONB NOT NULL,     -- Symptom[]
  notes TEXT,
  source TEXT NOT NULL,        -- form | mcp | import
  created_at TEXT NOT NULL     -- ISO 8601 UTC
);
CREATE INDEX sessions_spot_date_idx ON sessions (spot_id, date);

CREATE TABLE audit_decisions (
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL,
  anomaly TEXT NOT NULL,
  session_ids JSONB NOT NULL,
  choice TEXT NOT NULL,
  reason TEXT NOT NULL,
  at TEXT NOT NULL             -- ISO 8601 UTC
);
```

Les dates sont gardées en texte au format du contrat (`src/lib/types.ts`) : aucune
conversion de fuseau, et ce qu'on relit est exactement ce qu'on a écrit.

Requêtes : **toujours paramétrées** (`$1`, `$2`…), jamais de concaténation de
valeurs. Les filtres simples (spot, pratique, période) sont faits en SQL ; ville et
waterman (insensibles à la casse) sont réappliqués par `matchesFilter`.

## Pourquoi `@neondatabase/serverless`

- Driver **HTTP** : une requête = un appel `fetch`, pas de connexion TCP à garder
  ouverte, donc adapté aux fonctions serverless de Vercel (pas d'épuisement du pool).
- Neon est la base Postgres proposée par l'intégration Vercel Marketplace, avec une
  offre gratuite suffisante pour le projet.
- Une seule dépendance, sans ORM : le code SQL tient dans `postgres.ts`.

## Créer une base Neon gratuite et brancher `DATABASE_URL`

1. Sur Vercel, ouvrir le projet → onglet **Storage** → **Create Database** →
   **Neon (Serverless Postgres)** → offre **Free**, région la plus proche (Europe).
2. Lier la base au projet pour les environnements Production, Preview et
   Development. L'intégration crée la variable `DATABASE_URL` toute seule.
3. Redéployer : au premier appel, les tables sont créées et amorcées.
4. En local (facultatif) : `vercel env pull .env.local`, ou copier l'URL de
   connexion Neon dans `.env.local` (jamais commité) :
   `DATABASE_URL=postgresql://…neon.tech/neondb?sslmode=require`.

Pour repartir de zéro : `DROP TABLE sessions, audit_decisions;` dans la console SQL
Neon ; les tables seront recréées et réamorcées au prochain appel.

## Tests

- `repository.test.ts` : une **même suite de contrat** exécutée sur la mémoire et sur
  Postgres avec un faux client SQL en mémoire (`test-utils.ts`), sans réseau.
- `postgres.test.ts` : initialisation unique, nouvel essai après échec, SQL
  paramétré, décodage du JSONB.
- `store.test.ts` : choix du stockage selon `DATABASE_URL`.
