# Contribuer à Line-up

Équipe « Epi&CoAuthoredByClodeOpus5.5 », Nuit de l'Info 2026. Lisez d'abord [AGENTS.md](AGENTS.md) : stack, contrat de données et carte des périmètres.

## Démarrer

```sh
npm ci            # installe les dépendances et active le hook pre-push (.githooks)
cp .env.example .env.local
npm run dev
```

Si le hook n'est pas actif : `git config core.hooksPath .githooks`.

## Workflow Git

1. **Une branche par périmètre** : `feat/<perimetre>` (ex. `feat/post-session`), créée depuis `main` à jour.
2. **Petites PR** vers `main`, une fonctionnalité à la fois, relues par le propriétaire du périmètre (voir `.github/CODEOWNERS`).
3. **Un commit toutes les 30 à 45 min** : le défi Toyota note la régularité. Pas de méga-commit à 6h du matin.
4. **Préfixes conventionnels** : `feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`, `ci:`.
5. **Rebase plutôt que merge** pour se mettre à jour : `git fetch origin && git rebase origin/main`.
6. **Jamais de `git push --force`** sur une branche partagée ni sur `main`.
7. **Ne modifiez que vos fichiers.** Besoin de toucher un autre périmètre : demandez à son propriétaire.

## Andon : Quality Gate rouge

`main` est protégée par le Quality Gate SonarCloud et la CI GitHub Actions.
Si la CI ou le Quality Gate passe au rouge sur `main` :

- on **arrête de merger** et on le signale tout de suite à l'équipe ;
- l'auteur du commit fautif **répare en moins de 30 minutes** ;
- sinon, on **revert** le commit (`git revert <sha>`) et on corrige à tête reposée.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur local |
| `npm run lint` | ESLint (no-console, no-any, eqeqeq, complexité ≤ 12) |
| `npm run typecheck` | types Next + `tsc --noEmit` |
| `npm test` | tests Vitest |
| `npm run test:coverage` | couverture (LCOV dans `coverage/`, cible ≥ 60 %) |
| `npm run check` | lint + typecheck + tests (lancé par le hook pre-push) |
| `npm run verify` | check + build, à lancer avant d'ouvrir une PR |

## Qualité attendue

- Logique dans des fonctions pures de `src/lib/**`, avec un `*.test.ts` à côté.
- Pas de `any`, pas de `console.log`, pas de code mort ni de duplication.
- Interface en français, accessible (labels, contraste, clavier), mobile d'abord.
- Aucun secret dans le code : voir [SECURITY.md](SECURITY.md).
