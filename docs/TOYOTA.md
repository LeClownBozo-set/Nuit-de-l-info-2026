# Défi Toyota « Développez façon TPS »

Ce document explique comment l'équipe s'inscrit au défi Toyota et comment le repo répond à son barème. Il reprend le règlement officiel publié sur [github.com/Haingue/nuitdelinfo2026](https://github.com/Haingue/nuitdelinfo2026), à relire en cas de doute, car seul le texte de ce dépôt fait foi.

> Rien dans ce document n'atteste qu'une étape est faite. L'état réel se lit dans la [checklist](#checklist-pour-lhumain), cochée à la main.

## Principe du défi

Toyota note la façon dont on fabrique le produit, pas seulement le résultat. Le défi reprend quatre principes du Toyota Production System :

| Principe | Ce qu'il veut dire chez nous |
|---|---|
| **Jidoka** : la ligne s'arrête au premier défaut | la CI et le Quality Gate SonarCloud bloquent le merge sur `main` |
| **Kaizen** : amélioration continue | on suit la trajectoire du score, pas seulement sa valeur finale |
| **Heijunka** : lissage de la production | un commit toutes les 30 à 45 minutes, pas de rush à 6 h |
| **Poka-yoke** : anti-erreur | lint, typecheck et tests avant chaque push, schéma Zod partagé |

Le workflow fourni par Toyota lance à chaque push sur `main` un contrôle de conformité, les tests, un scan SonarCloud et un audit des dépendances (Trivy). Le [leaderboard](https://haingue.github.io/nuitdelinfo2026/) est mis à jour toutes les 15 minutes.

## Procédure d'inscription

Ordre à respecter : SonarCloud d'abord (il fournit la clé d'organisation demandée par l'issue), puis l'issue, puis le workflow.

### 1. Repo public

Le repo [LeClownBozo-set/Nuit-de-l-info-2026](https://github.com/LeClownBozo-set/Nuit-de-l-info-2026) doit rester **public** de l'inscription jusqu'à la clôture.

### 2. SonarCloud : compte et import du repo

1. Se connecter sur [sonarcloud.io/login](https://sonarcloud.io/login) **avec le compte GitHub**.
2. **Seul le propriétaire du repo GitHub** fait l'import : « Import repository from GitHub », puis choisir le repo.
3. Noter la **clé d'organisation** : c'est le segment d'URL `sonarcloud.io/CLE`. Elle est aussi visible dans [la liste des organisations](https://sonarcloud.io/account/organizations), colonne « key ». Ce n'est pas forcément le login GitHub (SonarCloud peut reprendre le display name) : recopier la valeur exacte.
4. Dans le projet SonarCloud : **Administration → Analysis Method → désactiver « Automatic Analysis »**. Sinon le scan du workflow échoue avec `You are running CI analysis while Automatic Analysis is enabled`.
5. Ne configurer **aucune exclusion** de fichiers : le règlement exige un scan sur l'intégralité du code. La clé de projet et le reste sont déduits par le workflow.

### 3. Token SonarCloud et secret GitHub

1. Générer un token sur [My account → Access tokens](https://sonarcloud.io/account/access-tokens) (nom suggéré : `nuitdelinfo2026`), **depuis le compte qui a fait l'import**.
2. Dans le repo GitHub : `Settings → Secrets and variables → Actions → New repository secret`.
3. Nom : **`SONAR_TOKEN`** (exactement, en majuscules). Valeur : le token, sans espace ni retour à la ligne.
4. Le token est propre à l'équipe. Il ne doit jamais apparaître dans le code, dans un fichier `.env` commité ou dans un message.

### 4. Issue d'inscription

Ouvrir [l'issue d'inscription](https://github.com/Haingue/nuitdelinfo2026/issues/new?template=inscription.yml) et remplir :

| Champ | Valeur |
|---|---|
| Nom de votre équipe | `Epi&CoAuthoredByClodeOpus5.5` (unique : c'est le nom affiché sur le leaderboard) |
| URL de votre repository GitHub public | `https://github.com/LeClownBozo-set/Nuit-de-l-info-2026` |
| Clé de votre organisation SonarCloud | la clé notée à l'étape 2 |
| Engagement | cocher « Notre repository est public et nous acceptons le règlement du défi » |

Attendre le commentaire du bot « ✅ Inscription validée » et le label `inscrit ✅`. Le bot répond avec un **fichier d'appel personnalisé** qui contient le `team-name` et l'empreinte d'identité (`identity-hash`) de l'équipe.

### 5. Copier le workflow SANS modification

Toute différence avec le fichier généré, même d'un caractère, entraîne la **disqualification**. Méthode sûre, recommandée par le guide de dépannage officiel :

1. Sur la page de l'issue, ouvrir le bloc `yaml` du bot (bouton de copie du bloc ou vue **Raw**).
2. Dans le repo GitHub, **Add file → New file**, chemin `.github/workflows/appeler-tps-challenge.yml`.
3. Coller tel quel et commiter depuis l'interface web (elle garantit des fins de ligne LF).
4. Ne jamais le reformater : pas de Prettier, pas d'éditeur qui change les apostrophes ou l'indentation. Le fichier ne doit plus être touché par personne.
5. Il cohabite avec notre CI interne `.github/workflows/ci.yml` : ce sont deux fichiers distincts, on ne fusionne rien.

Le bloc `secrets` généré doit rester tel quel :

```yaml
secrets:
  SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
```

### 6. Protéger `main` avec le Quality Gate obligatoire

Le règlement exige que le merge soit bloqué si le Quality Gate est rouge.

1. `Settings → Branches` (ou `Settings → Rules → Rulesets`) → règle sur `main`.
2. Activer **Require a pull request before merging**.
3. Activer **Require status checks to pass before merging**, puis ajouter le check du Quality Gate SonarCloud et les jobs du workflow Toyota. Les checks n'apparaissent dans la liste qu'après une première exécution du workflow : revenir sur ce réglage après le premier push.
4. Interdire les force-push et la suppression de `main`.

### 7. Collaborateurs

Ajouter les 7 autres membres de l'équipe dans `Settings → Collaborators`. Le scoring analyse les commits de toute l'équipe : chacun commite avec son propre compte.

### 8. Premier push et vérification

1. Pousser sur `main` et ouvrir l'onglet **Actions** : la run « TPS Challenge — Appel de l'usine qualité » doit passer.
2. Lire le résumé de run (« 🏭 Rapport d'usine »).
3. Vérifier que l'équipe apparaît sur le [leaderboard](https://haingue.github.io/nuitdelinfo2026/) au cycle suivant (15 minutes).
4. En cas d'erreur : [guide de dépannage officiel](https://github.com/Haingue/nuitdelinfo2026/blob/main/docs/DEBOGAGE.md), puis si besoin une [issue d'entraide](https://github.com/Haingue/nuitdelinfo2026/issues/new?template=entraide.yml) avec le lien de la run.

## Conditions d'éligibilité

Le projet n'est évalué que si **toutes** ces conditions sont réunies :

1. Repo public sur GitHub, de l'inscription à la clôture.
2. Workflow d'appel strictement conforme au fichier généré à l'inscription.
3. Branche `main` protégée : merge bloqué si le Quality Gate est rouge.
4. **Au moins 20 commits** sur la nuit.
5. Scan sur l'intégralité du code, sans exclusion dans SonarCloud.
6. Token SonarCloud propre à l'équipe.
7. Empreinte d'identité générée à l'inscription et embarquée dans le workflow.

## Barème complet (100 points, plus bonus et malus)

### A. Qualité à la livraison : 60 points

| Critère | Points | Calcul |
|---|---|---|
| Quality Gate SonarCloud vert sur le dernier scan de `main` | 20 | tout ou rien |
| Note de maintenabilité (`sqale_rating`) | 15 | A = 15, B = 10, C = 5, D/E = 0 |
| Note de sécurité | 10 | A = 10, B = 6, C = 3, D/E = 0 |
| Couverture de tests SonarCloud | 10 | proportionnelle jusqu'à 60 %, 10 points au-delà |
| Zéro vulnérabilité critique ou haute dans les dépendances | 5 | audit Trivy du dernier scan |

Les tests lancés par la CI servent de garde-fou mais ne rapportent pas de points en eux-mêmes : seule la couverture mesurée par SonarCloud compte.

### B. Kaizen, la trajectoire : 40 points

| Critère | Points | Calcul |
|---|---|---|
| Pente de progression | 20 | écart entre le score total du premier scan et celui du dernier |
| Résilience (Jidoka) | 10 | chaque Quality Gate rouge ramené au vert |
| Heijunka | 10 | régularité des commits sur les 8 heures de la nuit |

### C. Bonus et malus

| Événement | Points |
|---|---|
| Aucun Quality Gate rouge resté plus de 30 minutes consécutives | **+5** |
| Régression du scan N corrigée au scan N+1 | **+3** |
| Dernier scan en régression par rapport au précédent | **−5** |
| Quality Gate rouge à la fin de la nuit | **−10** |
| Projet hors sujet du thème général | **−50** |

## Comment notre repo répond au barème

| Exigence | Ce que fait le repo | État sur `main` |
|---|---|---|
| Tests JS/TS détectés par le workflow | Vitest, script `npm test` (`vitest run`) | en place |
| Rapport de couverture pour SonarCloud | `@vitest/coverage-v8` à la **même version** que Vitest, reporter `lcov` dans `coverage/` (voir `vitest.config.mts`) | en place |
| Couverture ≥ 60 % | logique dans des fonctions pures de `src/lib/**`, un `*.test.ts` à côté de chaque module | en cours, à mesurer avec `npm run test:coverage` |
| Maintenabilité A | TypeScript strict, ESLint (config Next), pas de `any`, pas de `console.log`, pas de code mort ni de duplication | en place pour le socle |
| Sécurité A | aucun secret dans le code (`.env*` ignoré, seul `.env.example` est versionné), appels IA uniquement côté serveur | en place |
| Dépendances sans vulnérabilité critique ou haute | dépendances à jour, `npm audit` à surveiller | à vérifier avant la fin de la nuit |
| CI interne (Jidoka) | `.github/workflows/ci.yml` : lint, typecheck, tests avec couverture, build, sur chaque push et PR vers `main` ; la couverture est publiée en artefact | en place |
| Quality Gate obligatoire | workflow Toyota + protection de `main` | prévu (voir checklist) |
| Poka-yoke local | hook `.githooks/pre-push` qui lance `npm run check` ; activé par `npm install` (script `prepare` : `git config core.hooksPath .githooks`) | en place |
| Dépendances suivies | `.github/dependabot.yml` | en place |
| Revue par périmètre | `.github/CODEOWNERS` et modèle de PR | en place (pseudos à compléter) |
| Heijunka | un commit toutes les 30 à 45 minutes par personne, préfixes `feat:`, `fix:`, `test:`, `refactor:`, `docs:` | règle d'équipe, voir [AGENTS.md](../AGENTS.md) |
| 20 commits minimum | 8 personnes qui commitent régulièrement | en cours |

### Commandes utiles

```bash
npm test               # tests Vitest
npm run test:coverage  # couverture, LCOV dans coverage/lcov.info
npm run check          # lint + typecheck + tests : à lancer avant chaque push
npm audit --omit=dev   # vulnérabilités des dépendances de production
```

### Réflexes pendant la nuit

- **Gate rouge** : on arrête d'empiler des fonctionnalités et on le ramène au vert dans le commit suivant (+3, et +5 si jamais plus de 30 minutes de rouge).
- **Dernier scan** : il doit être au moins aussi bon que l'avant-dernier (sinon −5). Pas de gros commit risqué juste avant 8 h.
- **Fichier d'appel** : personne ne le modifie, même pour un espace.
- **Nom du repo** : le workflow déduit la clé du projet SonarCloud du nom du repo (`<propriétaire>_<nom>`). Renommer le repo envoie les scans vers un projet qui n'existe pas : le run reste vert, mais le log affiche « Échec de la récupération du Quality Gate: HTTPError » et le scan n'est pas compté. C'est arrivé le 4 décembre vers 03h20, avec le passage de `Nuit-du-goon-2026` à `Nuit-de-l-info-2026`. Correctif : dans SonarCloud, *Administration → Update Key* avec la nouvelle clé, puis relancer le workflow.

## Checklist pour l'humain

À cocher au fur et à mesure dans ce fichier. Aucune case n'est cochée d'avance.

- [ ] Repo `LeClownBozo-set/Nuit-de-l-info-2026` public
- [ ] Compte SonarCloud créé avec le compte GitHub du propriétaire du repo
- [ ] Repo importé dans SonarCloud par le propriétaire
- [ ] Clé d'organisation SonarCloud notée : `__________`
- [ ] « Automatic Analysis » désactivée dans SonarCloud
- [ ] Aucune exclusion de fichiers configurée dans SonarCloud
- [ ] Token SonarCloud généré par le propriétaire
- [ ] Secret GitHub `SONAR_TOKEN` créé
- [ ] Issue d'inscription ouverte (lien : `__________`)
- [ ] Commentaire « ✅ Inscription validée » et label `inscrit ✅` reçus
- [ ] Workflow `.github/workflows/appeler-tps-challenge.yml` collé via l'interface web, sans modification
- [ ] Première run du workflow verte dans l'onglet Actions
- [ ] Protection de `main` : PR obligatoire, status checks Quality Gate et workflow requis, force-push interdit
- [ ] 7 collaborateurs ajoutés
- [ ] Équipe visible sur le leaderboard
- [ ] Couverture SonarCloud ≥ 60 %
- [ ] Maintenabilité A et sécurité A dans SonarCloud
- [ ] `npm audit` sans vulnérabilité critique ou haute
- [ ] Au moins 20 commits sur `main`
- [ ] Quality Gate vert au dernier scan de la nuit
