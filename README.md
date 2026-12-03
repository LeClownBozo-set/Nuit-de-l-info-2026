# Line-up : suivre l'activité des surfeurs et leur exposition au milieu

Projet de l'équipe **Nuit du Goon** pour la Nuit de l'Info 2026, sujet n°3 porté par **Surfrider Foundation Europe**.

Line-up accompagne les surfeur·euse·s **avant** leur session (houle, marée, vent, qualité de l'eau) et **après** (débrief en 30 secondes à la place de la fiche papier). Les données sont agrégées et exportables pour appuyer le plaidoyer de Surfrider en faveur d'une surveillance des eaux toute l'année.

**Démo en ligne : à venir** <!-- URL Vercel de production à renseigner par l'humain, voir docs/DEPLOIEMENT.md -->

> Légende d'état utilisée dans ce README : **en place** = sur `main` ; **en cours** = point de raccordement présent, fonctionnalité en développement ; **prévu** = pas encore sur `main`.

## Le problème

- **Un tiers des surfeurs** ont déjà eu une otite, une gastro-entérite ou une irritation après une session.
- La surveillance européenne de la qualité des eaux de baignade **n'a lieu qu'en été**, alors que les surfeurs sont à l'eau toute l'année.
- Surfrider a besoin de données sur la **fréquence de pratique**, le **temps d'exposition** et les **observations sur le milieu**. Aujourd'hui, elles passent par une fiche papier fastidieuse, et aucun outil de suivi après la session n'existe, contrairement au running ou au vélo.

## Ce que fait Line-up

### Avant la session

Le surfeur choisit son spot et retrouve au même endroit ce qu'il consulte déjà ailleurs : houle, période, vent, marée, température de l'eau, pluie des dernières 24 heures, webcam, et un indicateur de qualité de l'eau calculé à partir des fiches de la communauté.

- Liste des 8 spots de démo (Biarritz, Anglet, Hossegor, Seignosse, Guéthary, Lacanau, La Torche) : **en place**
- Page spot avec conditions et qualité de l'eau : **en cours** (conditions de démo ; Open-Meteo Marine et Forecast avec cache prévu)

### Après la session

Un débrief en 30 secondes remplace la fiche papier : spot, horaires, pratique, fréquentation, produits utilisés, déchets visibles, symptômes éventuels. Chaque fiche rapporte des jetons.

- Formulaire de débrief et historique : **en cours**
- Schéma de validation partagé entre le formulaire et le MCP : **prévu**

### Pour Surfrider

Un tableau de bord agrège les fiches par spot et exporte les données en CSV ou JSON pour l'expertise et le plaidoyer européen. Chaque chiffre affiché peut être vérifié : sessions utilisées, règle de calcul, date du calcul.

- Couche de données, export CSV/JSON et provenance des statistiques : **en place** dans `src/lib/data`
- Pages tableau de bord et export : **en cours**

## Captures

Emplacements prévus, à remplir avec des captures de la version déployée :

| Écran | Capture |
|---|---|
| Accueil : choix du spot | _à venir_ |
| Page spot : conditions et qualité de l'eau | _à venir_ |
| Débrief en 30 secondes | _à venir_ |
| Tableau de bord Surfrider | _à venir_ |
| Collection (casino) | _à venir_ |
| Fiche équipement caméléon | _à venir_ |

## Démarrage rapide

Prérequis : Node.js 22 et npm.

```bash
git clone https://github.com/Z3phyr1s/Nuit-du-goon-2026.git
cd Nuit-du-goon-2026
npm install                  # active aussi le hook pre-push (.githooks)
cp .env.example .env.local   # puis renseigner GEMINI_API_KEY (facultatif)
npm run dev                  # http://localhost:3000
```

Toutes les variables sont facultatives en local : sans `GEMINI_API_KEY`, les fonctionnalités IA basculent sur leur repli ; sans `DATABASE_URL`, les données restent en mémoire, amorcées par les sessions de démo.

## Stack

| Besoin | Choix |
|---|---|
| Application | Next.js 16 (App Router, sans `cacheComponents`), React 19, TypeScript strict, Tailwind CSS 4 |
| Tests | Vitest + `@vitest/coverage-v8` (rapport LCOV) |
| Données | couche unique `src/lib/data`, stockage mémoire ou Postgres (Neon) si `DATABASE_URL` |
| Validation | Zod |
| IA | API Gemini via `@google/genai`, côté serveur uniquement, avec repli sans IA |
| Houle et météo | Open-Meteo (Marine API et Forecast API, sans clé), avec cache |
| Graphiques | Recharts |
| MCP | `mcp-handler` et `@modelcontextprotocol/sdk` |
| Qualité | ESLint strict, CI GitHub Actions, SonarCloud |
| Hébergement | Vercel |

## Scripts npm

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | build de production |
| `npm run start` | sert le build de production |
| `npm run lint` | ESLint |
| `npm run typecheck` | génère les types de routes (`next typegen`) puis `tsc --noEmit` |
| `npm test` | tests Vitest |
| `npm run test:watch` | tests en mode surveillance |
| `npm run test:coverage` | couverture, rapport LCOV dans `coverage/` |
| `npm run check` | lint + typecheck + tests, à lancer avant chaque push (le hook pre-push le fait) |

## Structure du repo

```text
.
├── .github/              CI (workflows/ci.yml), CODEOWNERS, dependabot, modèle de PR
├── .githooks/pre-push    lance npm run check avant chaque push
├── docs/                 documentation (architecture, données, déploiement, démo, Toyota, prompts)
├── src/
│   ├── app/              pages et routes API (App Router)
│   ├── components/       composants d'interface, rangés par périmètre
│   └── lib/
│       ├── types.ts      contrat de données partagé
│       ├── labels.ts     libellés français
│       ├── data/         seule porte d'accès aux données (mémoire ou Postgres)
│       ├── mocks/        spots et sessions de démo
│       ├── ai.ts         helper Gemini avec repli
│       ├── conditions/   houle, vent, marée (personne 2)
│       ├── stats/        statistiques et qualité de l'eau (personne 4)
│       └── casino/       jetons et cartes (personne 6)
├── AGENTS.md             contexte, contrat et carte des périmètres
└── CONTRIBUTING.md       workflow Git et andon Quality Gate
```

## Documentation

| Document | Contenu |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | diagramme, contrat de données, points de raccordement, choix techniques |
| [docs/DATA.md](docs/DATA.md) | couche de données, schéma Postgres, `DATABASE_URL` |
| [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md) | déploiement Vercel, variables, vérifications, rollback |
| [docs/DEMO.md](docs/DEMO.md) | scénario de démo de 5 minutes pour les jurys |
| [docs/TOYOTA.md](docs/TOYOTA.md) | inscription et barème du défi Toyota |
| [AGENTS.md](AGENTS.md) | contexte, stack imposée, règles d'équipe |
| [CONTRIBUTING.md](CONTRIBUTING.md) | workflow Git, revue, andon |
| [SECURITY.md](SECURITY.md) | politique de sécurité |
| [docs/prompts/](docs/prompts/) | prompts de départ par rôle |

## Défis

Chaque défi est intégré à l'application, jamais un projet à part.

### Cyberg « IA qu'à demander » : serveur MCP

Un endpoint MCP en HTTP permet à un assistant IA de consulter Line-up et d'enregistrer une fiche de session en langage naturel, avec authentification (`MCP_API_KEY`), validation par le même schéma que le formulaire, confirmation avant écriture et protection contre l'injection de prompt. État : **prévu** (endpoint `/api/mcp`).

Documentation : `docs/MCP.md` (à venir) ; brief du rôle : [docs/prompts/05-serveur-mcp.md](docs/prompts/05-serveur-mcp.md).

_Section complétée par le propriétaire du périmètre._

### Salvia « GreenSkill » : éco-conception

Une skill Claude `/greenskill-analyser` détecte et corrige les anti-patterns énergivores de notre propre code, avec des mesures avant/après. État : **prévu**.

Documentation : `docs/GREENSKILL.md` (à venir) ; brief du rôle : [docs/prompts/07-greenskill-et-qualite-du-code.md](docs/prompts/07-greenskill-et-qualite-du-code.md).

_Section complétée par le propriétaire du périmètre._

### CGI « All in sur l'expérience utilisateur » : casino et IA

Chaque spot affiche ses cotes du jour, commentées par un croupier IA qui peut bluffer ; chaque fiche rapporte des jetons, qui débloquent des cartes à collectionner ; la page 404 devient « Rien ne va plus ». État : **en cours** (barème de jetons minimal et composant `SpotOdds` en place, page collection en construction).

Brief du rôle : [docs/prompts/06-casino-spot-odds-et-cartes.md](docs/prompts/06-casino-spot-odds-et-cartes.md).

_Section complétée par le propriétaire du périmètre._

### BGH « Data Detective » : traçabilité et anomalies

Le score de qualité de l'eau affiché sur un spot est traçable : sessions utilisées, règle de calcul en clair, date du calcul. On peut simuler des anomalies (doublons, météo manquante, incohérences) et consigner la décision prise. État : **en cours** (provenance et journal des décisions dans le contrat de données, panneau `TrustPanel` en construction).

Brief du rôle : [docs/prompts/04-donnees-surfrider-et-data-detective.md](docs/prompts/04-donnees-surfrider-et-data-detective.md).

_Section complétée par le propriétaire du périmètre._

### Decathlon « Description Produit Caméléon »

La page produit change d'interface, de ton et d'indicateurs selon l'article consulté (par exemple combinaison ou crème solaire minérale côté surf). État : **en cours** (page en construction).

Brief du rôle : [docs/prompts/08-equipement-cameleon.md](docs/prompts/08-equipement-cameleon.md).

_Section complétée par le propriétaire du périmètre._

### Toyota « Développez façon TPS » : usine logicielle

Qualité construite à chaque commit : TypeScript strict, ESLint strict, tests Vitest avec couverture LCOV, CI GitHub Actions, hook pre-push, SonarCloud et Quality Gate obligatoire sur `main`, commits réguliers de toute l'équipe. État : **en cours** (CI et hook en place ; inscription, SonarCloud et protection de `main` à faire, voir la checklist).

Documentation : [docs/TOYOTA.md](docs/TOYOTA.md).

_Section complétée par le propriétaire du périmètre._

## Équipe

Huit personnes, chacune avec son périmètre de fichiers (détail dans [AGENTS.md](AGENTS.md)) :

| Rôle | Périmètre |
|---|---|
| 1. Lead technique | socle, contrat de données, couche de données, CI, déploiement, défi Toyota |
| 2. Pré-session | accueil, pages spot, conditions (Open-Meteo) |
| 3. Post-session | débrief en 30 secondes, historique, validation, API sessions |
| 4. Données | tableau de bord Surfrider, export, statistiques, Data Detective |
| 5. MCP | serveur MCP (défi Cyberg) |
| 6. Casino | jetons, cotes des spots, collection (défi CGI) |
| 7. GreenSkill | skill d'éco-conception (défi Salvia) |
| 8. Équipement | fiches produit caméléon (défi Decathlon) |

## Licence

MIT (à confirmer par l'équipe ; aucun fichier `LICENSE` n'est encore présent dans le repo).
