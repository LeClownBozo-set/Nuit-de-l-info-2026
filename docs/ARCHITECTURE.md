# Architecture de Line-up

Line-up est **un seul projet Next.js** (App Router, TypeScript strict, Tailwind) à la racine du repo, déployé sur Vercel. Toutes les pages, routes API et le serveur MCP lisent et écrivent les données par une seule porte : `src/lib/data/`.

> Légende d'état : **en place** = présent sur `main` ; **socle** = point de raccordement présent avec une version minimale, à enrichir par le propriétaire du périmètre ; **prévu** = pas encore sur `main`.

## Vue d'ensemble

```mermaid
flowchart LR
  subgraph Clients
    U["Surfeur·euse (navigateur mobile)"]
    A["Assistant IA (client MCP)"]
  end

  subgraph App["Next.js sur Vercel"]
    P["Pages : accueil, spots, débrief, historique, dashboard, collection, équipement"]
    API["Routes API : /api/sessions, /api/export"]
    MCP["Endpoint MCP : /api/mcp"]
    DATA["src/lib/data : seule porte d'accès"]
    COND["src/lib/conditions : fetchConditions"]
    STATS["src/lib/stats : computeSpotStats"]
    AI["src/lib/ai : askGemini, repli sans IA"]
  end

  subgraph Stockage
    REPO["Interface Repository (store.ts)"]
    MEM[("Mémoire, amorcée par les sessions de démo")]
    PG[("Postgres Neon si DATABASE_URL")]
  end

  OM["Open-Meteo : Marine API et Forecast API"]
  GEM["API Gemini"]

  U --> P
  U --> API
  A --> MCP
  P --> DATA
  API --> DATA
  MCP --> DATA
  DATA --> REPO
  REPO --> MEM
  REPO -. "si DATABASE_URL" .-> PG
  DATA --> COND
  DATA --> STATS
  COND -. "fetch avec revalidate 1800 s" .-> OM
  P --> AI
  API --> AI
  AI -. "si GEMINI_API_KEY" .-> GEM
```

Les traits pointillés désignent des liens optionnels : sans Postgres, sans clé Gemini ou sans réseau, l'application fonctionne avec le store mémoire, les données de démo et les replis sans IA.

## État par brique

| Brique | Fichiers | État sur `main` |
|---|---|---|
| Contrat de données | `src/lib/types.ts`, `src/lib/labels.ts` | en place |
| Couche d'accès | `src/lib/data/index.ts`, `csv.ts` | en place |
| Stockage | `src/lib/data/repository.ts` (interface), `memory.ts`, `postgres.ts`, `store.ts` (sélection) | en place : Postgres si `DATABASE_URL`, mémoire sinon (détails dans [DATA.md](DATA.md)) |
| Données de démo | `src/lib/mocks/**` (8 spots réels de la côte atlantique, sessions générées) | en place |
| Helper IA | `src/lib/ai.ts` (`askGemini`, `askGeminiJson`, délai de 8 s) | en place |
| Conditions | `src/lib/conditions/index.ts` | en place : Open-Meteo Marine et Forecast (cache 30 min), marée, score « ça rentre », repli démo |
| Statistiques | `src/lib/stats/index.ts` | en place : score pondéré par la récence, détection et simulation d'anomalies, classement qualité, agrégats dashboard |
| Jetons casino | `src/lib/casino/tokens.ts` | en place : barème de jetons, cartes et roulette |
| `SpotOdds`, `TrustPanel` | `src/components/casino/`, `src/components/trust/` | en place, branchés sur `/spots/[id]` |
| Accueil (liste des spots) | `src/app/page.tsx` | en place |
| Pages spot, débrief, historique, dashboard, collection, équipement | `src/app/**` | en place (`/spots/[id]`, `/session/new`, `/session/history`, `/dashboard`, `/dashboard/qualite/[spotId]`, `/collection`, `/equipement`) |
| Validation Zod partagée | `src/lib/validation/session.ts` | en place (formulaire, `/api/sessions` et `/api/mcp`) |
| Routes API sessions et export | `src/app/api/sessions/**`, `src/app/api/export/**` | en place |
| Endpoint MCP | `src/app/api/mcp/**`, `src/lib/mcp/**` | en place : Streamable HTTP (`mcp-handler`), 5 outils, Bearer + confirmation HMAC |

## Contrat de données

Résumé de [`src/lib/types.ts`](../src/lib/types.ts), qui fait foi. Toute modification passe par la personne 1.

### Énumérations

| Type | Valeurs |
|---|---|
| `Practice` | `surf`, `bodyboard`, `kitesurf`, `windsurf`, `paddle`, `nage`, `autre` |
| `Product` | `creme-solaire`, `parfum-deodorant`, `creme-hydratante`, `maquillage`, `essence`, `cigarette`, `engrais-pesticides`, `peintures`, `autre` |
| `WasteType` | `plastique`, `filets-cordages`, `megots`, `mousse-polystyrene`, `dechet-sanitaire`, `hydrocarbures`, `autre` |
| `Symptom` | `otite`, `gastro`, `irritation`, `autre` |
| `SessionSource` | `form`, `mcp`, `import` |
| `AnomalyKind` | `duplicate`, `missing-weather`, `inconsistent` |
| `ExportFormat` | `csv`, `json` |

Les libellés français affichés à l'écran sont dans `src/lib/labels.ts`.

### Entités

| Entité | Champs | Remarques |
|---|---|---|
| `Spot` | `id`, `name`, `city`, `lat`, `lon`, `webcamUrl?`, `seabed?` | `seabed` : nature du fond (`sable`, `roche`, `sable-roche`), affichée avec la marée |
| `SurfSession` | `id`, `spotId`, `waterman`, `practice`, `date` (YYYY-MM-DD), `startTime` et `endTime` (HH:mm), `durationMin`, `crowd`, `products`, `waste`, `symptoms`, `notes?`, `source`, `createdAt` (ISO 8601) | reprend la fiche papier Surfrider, plus les symptômes |
| `SurfSessionInput` | `SurfSession` sans `id`, `createdAt`, `source` | ce que saisit l'utilisateur ; le serveur complète le reste |
| `Crowd` | `bathers`, `practitioners`, `fishingBoats`, `leisureBoats`, `sailBoats` | fréquentation |
| `WasteObservation` | `type`, `count` | déchets visibles |
| `Conditions` | `spotId`, `at`, `waveHeightM`, `wavePeriodS`, `waveDirDeg`, `windKmh`, `windDirDeg`, `seaTempC?`, `tide?` (`nextHigh`, `nextLow`), `rainMm24h` (`null` si manquant), `origin` (`live` ou `mock`) | `origin` dit si la donnée vient d'Open-Meteo ou de la démo |
| `SpotStats` | `spotId`, `sessionsCount`, `lastReportAt`, `waterQualityScore` (0-100 ou `null`), `avgCrowd`, `topProducts`, `topWaste`, `provenance` | |
| `Provenance` | `sessionIds`, `rule` (règle de calcul en clair), `computedAt` | traçabilité exigée par le défi Data Detective |
| `AuditDecision` | `id`, `spotId`, `anomaly`, `sessionIds`, `choice` (`accept` ou `keep-to-verify`), `reason`, `at` | décision humaine face à une anomalie |
| `SessionFilter` | `spotId?`, `city?`, `waterman?`, `practice?`, `from?`, `to?` | bornes de dates incluses |

### Fonctions de `src/lib/data`

| Fonction | Rôle |
|---|---|
| `listSpots()`, `getSpot(id)` | référentiel des spots |
| `getConditions(spotId)` | conditions du spot via `fetchConditions` |
| `createSession(input, source?)` | ajoute une fiche (`source` vaut `form` par défaut) |
| `listSessions(filter)` | fiches filtrées par `matchesFilter` |
| `getSpotStats(spotId, now?)` | statistiques via `computeSpotStats` |
| `exportSessions(filter, 'csv' \| 'json')` | export pour Surfrider |
| `addAuditDecision(input)`, `listAuditDecisions(spotId?)` | journal des décisions Data Detective |

## Points de raccordement entre rôles

Ces signatures sont un contrat : chaque propriétaire enrichit l'implémentation sans changer la signature.

| Point | Fichier | Propriétaire | Appelé par |
|---|---|---|---|
| `fetchConditions(spot, now?)` | `src/lib/conditions/index.ts` | personne 2 | `src/lib/data` |
| `computeSpotStats(spotId, sessions, conditions, now?)` | `src/lib/stats/index.ts` | personne 4 | `src/lib/data` |
| `<SpotOdds spotId />` | `src/components/casino/SpotOdds.tsx` | personne 6 | page spot |
| `<TrustPanel spotId />` | `src/components/trust/TrustPanel.tsx` | personne 4 | page spot |
| `awardTokens(session)` | `src/lib/casino/tokens.ts` | personne 6 | après l'envoi d'une fiche |
| `sessionInputSchema` | `src/lib/validation/session.ts` | personne 3 | route API sessions et serveur MCP `/api/mcp` |

La carte complète des périmètres est dans [AGENTS.md](../AGENTS.md).

## Choix techniques

### Next.js 16 sans `cacheComponents`

`cacheComponents` est désactivé dans `next.config.ts` et `"use cache"` n'est pas utilisé. On garde le rendu classique, que toute l'équipe maîtrise, pour éviter qu'un composant mis en cache affiche des données périmées pendant la démo. Les pages qui lisent des données vivantes (store, sessions, stats, conditions) exportent `export const dynamic = 'force-dynamic'`. Le cache réseau se règle appel par appel : `fetch(url, { next: { revalidate: 1800 } })` pour Open-Meteo.

### Une seule porte d'accès aux données

Pages, routes API et MCP passent tous par `src/lib/data`. Le stockage est derrière une interface `Repository` à deux implémentations : mémoire (local, tests, CI) et Postgres via `@neondatabase/serverless`, choisie par `store.ts` selon `DATABASE_URL`. Les appelants ne changent pas, et le MCP voit exactement les mêmes données que l'interface. Seules les fiches et les décisions d'audit sont persistées : les spots sont statiques et les conditions viennent d'Open-Meteo. Le schéma SQL est décrit dans [DATA.md](DATA.md).

### Logique en fonctions pures, composants minces

Les calculs (filtres, CSV, statistiques, jetons, conditions) sont des fonctions pures de `src/lib/**`, chacune avec un `*.test.ts` à côté. Les composants se contentent d'afficher. On vise ainsi une couverture d'au moins 60 % (défi Toyota) et une note de maintenabilité A sur SonarCloud. Les fonctions qui dépendent de l'heure prennent un paramètre `now` pour rester testables.

### IA avec repli systématique

Gemini est appelé uniquement côté serveur, par `src/lib/ai.ts`. `askGemini` renvoie `null` si la clé manque, si l'appel échoue ou s'il dépasse 8 secondes ; `askGeminiJson` renvoie aussi `null` si le JSON est invalide. Chaque appelant prévoit donc un texte ou un calcul de repli : l'application reste utilisable sans clé, en local comme pendant la démo. Le client est injectable (`setAiClient`) pour les tests.

### Sobriété (GreenSkill)

Open-Meteo ne demande pas de clé, et ses réponses sont mises en cache 30 minutes. Les données de démo permettent de travailler hors ligne. Les conditions portent un champ `origin` (`live` ou `mock`) pour ne jamais présenter une donnée de démo comme une mesure réelle.

### Qualité continue

ESLint strict (pas de `any`, pas de `console.log`, complexité limitée), TypeScript strict, Vitest avec couverture v8 en LCOV, CI GitHub Actions et hook pre-push. Le détail est dans [TOYOTA.md](TOYOTA.md).
