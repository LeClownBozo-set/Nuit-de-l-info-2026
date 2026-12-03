---
name: greenskill-analyser
description: Détecte et corrige le code qui consomme trop de réseau, de CPU, de mémoire ou d'I/O dans l'appli Next.js/TypeScript du repo (appels Open-Meteo répétés ou sans cache, fetch ou await dans une boucle, N+1, concaténation dans une boucle, export chargé en mémoire, re-rendus inutiles, timers non nettoyés, bundle trop lourd, requêtes sans pagination), puis mesure le gain avant/après et le consigne dans docs/GREENSKILL.md. À utiliser quand on demande de réduire la consommation, de faire de l'éco-conception, de rendre le code plus green ou sobre, d'analyser l'impact énergétique, ou sur /greenskill-analyser.
---

# GreenSkill : analyser et réduire la consommation du code

Le but est de trouver ce qui coûte vraiment (appels réseau, travail refait à chaque requête ou à chaque rendu), de le corriger sans changer le comportement, et de prouver le gain par une mesure. Une correction sans mesure ne va pas dans le rapport.

## 1. Délimiter le périmètre

- Par défaut : `src/`, c'est-à-dire le code de l'appli du sujet national. Si l'utilisateur cite un fichier, un dossier ou une page (« réduis la consommation de la page Spots »), on s'y limite.
- Ignorer les tests, les mocks (`src/lib/mocks/`), les scripts de seed et les fichiers générés : ils ne tournent pas en production.
- Chaque dossier de `src/` appartient à un membre de l'équipe. Avant de modifier un fichier hors du périmètre de l'utilisateur, le lui signaler pour qu'il prévienne le propriétaire.

## 2. Scanner

Lancer le premier passage statique depuis la racine du repo :

```sh
node .claude/skills/greenskill-analyser/scripts/scan.mjs src
```

Le script sort un JSON : `summary` (compte par impact et par règle) et `findings` (règle, fichier, ligne, extrait, piste de correction), triés par impact. Garder `summary` pour la comparaison avant/après.

Le script repère des motifs, il ne comprend pas le code. Pour chaque piste :
- ouvrir le fichier et lire le contexte ;
- vérifier que le code s'exécute souvent (à chaque requête, à chaque rendu, pour chaque spot ou chaque session) ;
- écarter les faux positifs en le disant, par exemple une boucle sur 3 éléments fixes ou un `readFileSync` dans un script lancé une seule fois.

Ensuite, faire la revue manuelle de ce que le script ne voit pas. Les fiches de `references/` donnent pour chaque anti-pattern le motif à chercher, un mauvais et un bon exemple, et la mesure à faire. Ne lire que celles utiles au périmètre :

| Fiche | Quand la lire |
|---|---|
| [references/reseau-io.md](references/reseau-io.md) | Appels Open-Meteo ou Gemini, couche `src/lib/data/`, routes API, serveur MCP |
| [references/cpu-memoire.md](references/cpu-memoire.md) | Calculs de stats, export CSV/JSON, parsing, boucles sur les sessions |
| [references/front.md](references/front.md) | Composants React, pages, `'use client'`, images, dépendances npm |
| [references/donnees.md](references/donnees.md) | Requêtes base, listes de sessions, payloads d'API, pagination |

## 3. Classer par impact

Impact = fréquence d'exécution × coût d'une exécution. Un appel réseau par spot sur la page d'accueil passe avant une regex dans une fonction appelée une fois par export.

- **Fort** : appel réseau ou requête base en trop, répété par requête ou par élément ; donnée externe non mise en cache.
- **Moyen** : travail CPU ou mémoire proportionnel au nombre de sessions, refait à chaque rendu ou à chaque requête ; bundle client alourdi.
- **Faible** : coût constant ou rare.

## 4. Proposer

Présenter un tableau court, du plus fort au plus faible impact :

| Fichier:ligne | Anti-pattern | Correction proposée | Mesure prévue |
|---|---|---|---|

Puis attendre l'accord de l'utilisateur. Ne rien modifier avant.

## 5. Appliquer

- Une correction par commit, préfixe `refactor:` (ou `fix:` si c'était aussi un bug, une fuite mémoire par exemple). Le message dit ce qui change et le gain mesuré.
- Le comportement visible ne change pas : mêmes données, même interface.
- Pas de dépendance ajoutée pour corriger un problème de sobriété, sauf accord explicite.
- Respecter les règles du repo : TypeScript strict, pas de `any`, pas de `console.log`, logique dans `src/lib/**` avec son test.

## 6. Vérifier

```sh
npm run lint && npm test
```

Si la logique modifiée n'a pas de test, en écrire un. Quand c'est possible, le test verrouille le gain, par exemple « la page Spots fait un seul appel Open-Meteo pour 8 spots » (voir la mesure des appels dans [references/reseau-io.md](references/reseau-io.md)).

## 7. Mesurer avant/après

Mesurer avant la correction, puis après, avec la même méthode et les mêmes données. Selon l'anti-pattern :

| Ce qu'on réduit | Comment mesurer |
|---|---|
| Appels réseau ou requêtes base | Test Vitest avec `vi.spyOn(globalThis, 'fetch')` ou un compteur sur la couche données : nombre d'appels pour un rendu de page |
| Taille du JS client | `npm run build`, puis taille de `.next/static/chunks` (`du -sb .next/static/chunks`), et JS transféré sur la page dans l'onglet Réseau du navigateur |
| Temps et mémoire d'un calcul ou d'un export | Script ou test qui lance la fonction sur un jeu réaliste (au moins 10 000 sessions) et relève `performance.now()` et `process.memoryUsage().heapUsed` ; prendre la médiane de 5 essais |
| Taille d'une réponse d'API | `curl -s <url> \| wc -c` |
| Re-rendus | Profiler des React DevTools : nombre de rendus du composant pour une même interaction |

Relancer aussi le scanner : la baisse de `summary` sert de mesure d'appoint, jamais de mesure unique.

## 8. Écrire le rapport

Ajouter une ligne par correction dans le journal de [docs/GREENSKILL.md](../../../docs/GREENSKILL.md) :

| Date et heure | Fichier | Anti-pattern | Correction | Avant | Après | Méthode de mesure | Commit |
|---|---|---|---|---|---|---|---|

Les valeurs sont celles réellement mesurées, avec leur unité. Si une mesure n'a pas pu être faite, l'écrire plutôt que d'estimer.
