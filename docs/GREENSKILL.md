# GreenSkill

Défi Salvia « GreenSkill » : un skill IA qui détecte et corrige le code qui consomme trop de réseau, de CPU, de mémoire ou d'I/O, appliqué au code de notre appli pendant la nuit, avec une mesure avant/après pour chaque correction.

## Utilisation

Depuis la racine du repo :

- **Claude Code** : `/greenskill-analyser`, ou une demande comme « réduis la consommation de la page Spots ». Le skill se déclenche aussi sur « éco-conception », « green », « sobriété ».
- **Gemini CLI** : `/greenskill src/lib/data` (le périmètre est optionnel, `src/` par défaut).
- **Scanner seul** : `node .claude/skills/greenskill-analyser/scripts/scan.mjs src`

Le skill délimite le périmètre, lance le scanner, relit chaque piste pour écarter les faux positifs, classe par impact, propose les corrections et attend l'accord avant de modifier quoi que ce soit. Il relance ensuite lint et tests, mesure avant/après et ajoute une ligne au journal ci-dessous.

## Contenu

| Fichier | Rôle |
|---|---|
| [SKILL.md](../.claude/skills/greenskill-analyser/SKILL.md) | Déroulé du skill et méthodes de mesure |
| [references/reseau-io.md](../.claude/skills/greenskill-analyser/references/reseau-io.md) | Appels dans une boucle, Open-Meteo sans cache, polling, N+1, écritures sans batch, I/O synchrone |
| [references/cpu-memoire.md](../.claude/skills/greenskill-analyser/references/cpu-memoire.md) | Concaténation dans une boucle, export chargé en mémoire, tri recalculé à chaque rendu, RegExp dans une boucle |
| [references/front.md](../.claude/skills/greenskill-analyser/references/front.md) | Composants client évitables, useEffect, timers et écouteurs non nettoyés, re-rendus, images, bundle |
| [references/donnees.md](../.claude/skills/greenskill-analyser/references/donnees.md) | SELECT sans limite, pagination, payloads d'API, calculs refaits à chaque visite |
| [scripts/scan.mjs](../.claude/skills/greenskill-analyser/scripts/scan.mjs) | Premier passage statique, sortie JSON, sans dépendance |
| [scripts/greenskill-scan.test.ts](../scripts/greenskill-scan.test.ts) | Tests Vitest du scanner, lancés par `npm test` |
| [greenskill.toml](../.gemini/commands/greenskill.toml) | Commande Gemini CLI qui reprend le même déroulé et les mêmes fiches |

## Règles du scanner

| Règle | Famille | Impact | Ce qui est repéré |
|---|---|---|---|
| `network-call-in-loop` | réseau | fort | `fetch`, `askGemini`, `getConditions` dans une boucle |
| `fetch-without-cache` | réseau | fort | `fetch` côté serveur sans `revalidate` ni `cache` |
| `await-in-loop` | réseau | moyen | `await` séquentiel dans un `for` ou `while` (N+1) |
| `select-all` | données | moyen | `SELECT *`, `select()` sans `limit()` |
| `string-concat-in-loop` | CPU et mémoire | moyen | `+=` d'une chaîne dans une boucle |
| `effect-without-deps` | front | moyen | `useEffect` sans tableau de dépendances |
| `listener-without-cleanup` | front | moyen | `setInterval` ou `addEventListener` sans nettoyage |
| `heavy-import` | front | moyen | import complet de `lodash` ou `moment` |
| `regex-in-loop` | CPU et mémoire | faible | `new RegExp` dans une boucle |
| `json-deep-copy` | CPU et mémoire | faible | `JSON.parse(JSON.stringify(...))` |
| `sync-fs` | I/O | faible | `readFileSync`, `writeFileSync` |
| `raw-img` | front | faible | `<img>` au lieu de `next/image` |

Le scanner ignore les commentaires, les chaînes, les tests et `node_modules`. Ses résultats sont des pistes : c'est la relecture du skill qui décide.

## Journal des corrections

Une ligne par correction réellement appliquée et mesurée.

| Date et heure | Fichier | Anti-pattern | Correction | Avant | Après | Méthode de mesure | Commit |
|---|---|---|---|---|---|---|---|
| 2026-12-04 03:45 | `src/app/dashboard/page.tsx` | `network-call-in-loop` | Classement de la qualité d'eau : un `getConditions` par spot notable remplacé par un seul `fetchConditionsForSpots` groupé | 8 requêtes Open-Meteo (4 spots × marine + forecast) | 2 requêtes (1 marine + 1 forecast) | `fetch` simulé avec Vitest, cache vidé, 4 spots notables | ce commit |

## Pistes relues et conservées

Le scanner propose des pistes ; la relecture peut conclure que le code est déjà le choix le plus sobre.

| Date et heure | Fichier | Règle | Pourquoi le code reste tel quel |
|---|---|---|---|
| 2026-12-04 04:00 | `src/components/session/SessionWizard.tsx` | `await-in-loop` | La file des fiches saisies hors ligne est envoyée une par une et s'arrête à la première erreur réseau. En parallèle, toutes les requêtes partiraient même si le réseau est encore coupé : le nombre d'appels serait le même au mieux, et plus élevé quand la connexion est instable. |
