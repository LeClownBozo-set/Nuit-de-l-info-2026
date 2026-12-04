# Line-up : suivre l'activité des surfeurs et leur exposition au milieu

Projet de l'équipe **Epi&CoAuthoredByClodeOpus5.5** pour la Nuit de l'Info 2026, sujet n°3 porté par **Surfrider Foundation Europe**.

Line-up accompagne les surfeur·euse·s **avant** leur session (houle, marée, vent, qualité de l'eau) et **après** (une fiche de session de 30 secondes à la place de la fiche papier). Les données sont agrégées et exportables pour appuyer le plaidoyer de Surfrider en faveur d'une surveillance des eaux toute l'année.

**Démo en ligne : https://nuitdelinfo-2026.vercel.app**

> Légende d'état utilisée dans ce README : **en place** = sur `main` ; **en cours** = point de raccordement présent, fonctionnalité en développement ; **prévu** = pas encore sur `main`.

## Avancement

État au vendredi 4 décembre, 04h : fonctionnalités des 8 rôles intégrées sur `main`, interface « bulletin de surf » sur toutes les pages, 457 tests, 80 % des lignes couvertes, CI verte, déploiement automatique sur Vercel à chaque push sur `main`.

| Partie | État | Où |
|---|---|---|
| Socle, contrat de données, couche de données (mémoire ou Postgres) | **en place** | `src/lib/data`, `src/lib/types.ts` |
| Interface « bulletin de surf » : tableau des spots à cases colorées, bandeaux d'eau profonde, en-tête commun | **en place** | `src/app/globals.css`, `src/components/PageHeader.tsx`, `src/components/ocean.tsx` |
| Accueil : bulletin des spots, carte atlantique et score « ça rentre » | **en place** | `/` |
| Page spot : conditions Open-Meteo, marée, webcam et raccords | **en place** | `/spots/[id]` |
| Fiche de session en 4 étapes avec résumé en direct, historique et validation Zod partagée | **en place** | `/session/new`, `/session/history`, `/api/sessions` |
| Tableau de bord Surfrider, classement qualité et export CSV/JSON | **en place** | `/dashboard`, `/dashboard/qualite/[spotId]`, `/api/export` |
| Score d'eau vérifiable et simulateur d'anomalies (BGH) | **en place**, affiché sur la page spot | `<TrustPanel spotId />` |
| Cotes des spots, croupier IA, cartes à collectionner avec effet 3D (CGI) | **en place**, cotes affichées sur la page spot | `/collection`, `<SpotOdds spotId />` |
| Fiche produit caméléon (Decathlon) | **en place**, liée sur la page spot | `/equipement`, `<SpotGearLink spotId />` |
| Skill d'éco-conception (Salvia) | **en place** | `/greenskill-analyser` |
| Serveur MCP (Cyberg) | **en place** : Streamable HTTP, 5 outils, confirmation en 2 temps | `/api/mcp` |
| Usine logicielle (Toyota) | **en place** : CI, hook pre-push, déploiement, workflow TPS Challenge (SonarCloud) sur `main`, `main` protégée (revue et contrôles obligatoires) | `.github/workflows` |

En production, l'IA tourne sur Gemini (`gemini-3.5-flash-lite`) : `/api/health?deep=1` renvoie `"ai":"gemini"`. Sans clé, chaque fonctionnalité IA garde un repli sans IA.

La correspondance point par point avec le sujet et chaque défi est dans [docs/CONFORMITE.md](docs/CONFORMITE.md).

## Le problème

- **Un tiers des surfeurs** ont déjà eu une otite, une gastro-entérite ou une irritation après une session.
- La surveillance européenne de la qualité des eaux de baignade **n'a lieu qu'en été**, alors que les surfeurs sont à l'eau toute l'année.
- Surfrider a besoin de données sur la **fréquence de pratique**, le **temps d'exposition** et les **observations sur le milieu**. Aujourd'hui, elles passent par une fiche papier fastidieuse, et aucun outil de suivi après la session n'existe, contrairement au running ou au vélo.

## Ce que fait Line-up

### Avant la session

Le surfeur choisit son spot et retrouve au même endroit ce qu'il consulte déjà ailleurs : houle, période, vent, marée, nature du fond (sable, roche), température de l'eau, pluie des dernières 24 heures, webcam, et un indicateur de qualité de l'eau calculé à partir des fiches de la communauté.

- Liste des 8 spots de démo (Biarritz, Anglet, Hossegor, Seignosse, Guéthary, Lacanau, La Torche) : **en place**
- Page spot avec conditions Open-Meteo (cache 30 min, repli démo), marée, webcam et qualité de l'eau : **en place** sur `/spots/[id]`
- Équipement adapté au spot (épaisseur de combinaison selon l'eau du jour, crème solaire déclarée sur le spot) : **en place** sur `/equipement?spot=…`

### Après la session

Une fiche de 30 secondes remplace la fiche papier : spot, horaires, pratique, fréquentation, produits utilisés, déchets visibles, symptômes éventuels. La fiche en cours s'affiche à côté du formulaire, telle qu'elle partira chez Surfrider. Chaque fiche rapporte des jetons.

- Fiche en 4 étapes avec file hors-ligne et historique : **en place** (`/session/new`, `/session/history`, `/api/sessions`)
- Schéma de validation partagé entre le formulaire et le MCP : **en place** (`src/lib/validation/session.ts`)
- Barème de jetons par fiche (`awardTokens`) : **en place**, appelé à l'envoi de la fiche

### Pour Surfrider

Un tableau de bord agrège les fiches par spot et exporte les données en CSV ou JSON pour l'expertise et le plaidoyer européen. Chaque chiffre affiché peut être vérifié : sessions utilisées, règle de calcul, date du calcul.

- Couche de données, export CSV/JSON et provenance des statistiques : **en place** dans `src/lib/data`
- Tableau de bord `/dashboard` : **en place**. Filtres partageables par URL, heures d'exposition, part des sessions hors saison officielle, symptômes par mois, produits et déchets.
- Export `/api/export?format=csv|json` : **en place**. Envoyé en flux, avec les colonnes de la fiche papier, le waterman pseudonymisé et les formules neutralisées pour les tableurs.

## Interface

Line-up se lit comme un bulletin de surf imprimé, posé sur la plage.

- **Le bulletin** : sur l'accueil, une ligne par spot et des cases colorées façon tableau de prévisions. Score, houle et période vont du bleu pâle (faible) au bleu profond (fort) ; vent et qualité de l'eau passent du vert (favorable) au rouge (défavorable). Une légende est affichée sous le tableau, la logique est dans `src/lib/conditions/board.ts`.
- **L'eau et la plage** : chaque page s'ouvre sur un bandeau d'eau profonde qui se termine par des vagues animées, puis le contenu sur fond sable ; le pied de page repart dans l'eau. Les vagues reprennent [Simple CSS Waves](https://codepen.io/goodkatz/pen/LYPGxQz) (Goodkatz, licence MIT).
- **Typographie** : Archivo condensé pour les titres, IBM Plex Sans pour le texte, IBM Plex Mono pour toutes les mesures, comme sur un relevé.
- **Lisibilité** : pictogrammes dessinés pour l'appli (pas d'emoji dans l'interface), parcours en trois temps et légende des scores sur l'accueil, fiche de session avec résumé en direct et boutons fixés en bas sur mobile.
- **Collection** : de vraies cartes à collectionner, cadre selon la rareté, illustration par catégorie, dos Line-up, inclinaison 3D et reflet holographique au survol.
- **Mouvement** : les sections apparaissent au défilement et l'en-tête reste visible, en CSS seul (`animation-timeline`).
- **Accessibilité** : contrastes AA vérifiés en clair comme en sombre, navigation au clavier, page en cours annoncée, toutes les animations coupées quand le système demande moins de mouvement.

Une sauvegarde de la version précédente de l'interface existe sur la branche locale `backup/interface-sobre`.

## Captures

Version actuelle, en mode clair :

| Écran | Capture |
|---|---|
| Accueil : bulletin des spots | ![Accueil](docs/captures/accueil.png) |
| Page spot : conditions et qualité de l'eau | ![Page spot](docs/captures/spot.png) |
| Fiche de session | ![Fiche de session](docs/captures/fiche.png) |
| Tableau de bord Surfrider | ![Données](docs/captures/donnees.png) |
| Collection (casino) | ![Collection](docs/captures/collection.png) |
| Fiche équipement caméléon | ![Équipement](docs/captures/equipement.png) |

## Démarrage rapide

Prérequis : Node.js 22 et npm.

```bash
git clone https://github.com/LeClownBozo-set/Nuit-de-l-info-2026.git
cd Nuit-de-l-info-2026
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
├── .claude/skills/       skill GreenSkill /greenskill-analyser (fiches d'anti-patterns, scanner)
├── .gemini/commands/     commande Gemini /greenskill
├── .github/              CI (workflows/ci.yml), déploiement Vercel (workflows/deploy.yml), CODEOWNERS, dependabot, modèle de PR
├── .githooks/pre-push    lance npm run check avant chaque push
├── docs/                 documentation (architecture, données, déploiement, démo, Toyota, GreenSkill, prompts)
├── scripts/              tests du scanner GreenSkill
├── src/
│   ├── app/              pages et routes API (App Router)
│   ├── components/       composants d'interface, rangés par périmètre (product/ : fiche caméléon)
│   ├── data/products/    catalogue Équipement (données Decathlon réduites, fiches Surfrider)
│   └── lib/
│       ├── types.ts      contrat de données partagé
│       ├── labels.ts     libellés français
│       ├── data/         seule porte d'accès aux données (mémoire ou Postgres)
│       ├── mocks/        spots et sessions de démo
│       ├── ai.ts         helper Gemini avec repli
│       ├── conditions/   houle, vent, marée (personne 2)
│       ├── validation/   schéma Zod partagé et règles de débrief (personne 3)
│       ├── stats/        statistiques et qualité de l'eau (personne 4)
│       ├── mcp/          outils, résolution de spots et sécurité MCP (personne 5)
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
| [docs/CONFORMITE.md](docs/CONFORMITE.md) | chaque exigence du sujet et des défis, et où la vérifier dans l'appli |
| [docs/MCP.md](docs/MCP.md) | serveur MCP `/api/mcp`, sécurité, configuration Claude/Gemini |
| [docs/TOYOTA.md](docs/TOYOTA.md) | inscription et barème du défi Toyota |
| [docs/GREENSKILL.md](docs/GREENSKILL.md) | skill d'éco-conception, règles du scanner, journal des corrections |
| [AGENTS.md](AGENTS.md) | contexte, stack imposée, règles d'équipe |
| [CONTRIBUTING.md](CONTRIBUTING.md) | workflow Git, revue, andon |
| [SECURITY.md](SECURITY.md) | politique de sécurité |
| [docs/prompts/](docs/prompts/) | prompts de départ par rôle |

## Défis

Chaque défi est intégré à l'application, jamais un projet à part.

### Cyberg « IA qu'à demander » : serveur MCP

Un endpoint MCP en Streamable HTTP sur `/api/mcp` (`mcp-handler` + `@modelcontextprotocol/sdk`) permet à un assistant IA de consulter Line-up et d'enregistrer une fiche de session en langage naturel. État : **en place**.

- **5 outils** : `list_spots`, `get_spot_conditions` (nom approximatif accepté), `where_should_i_surf` (croise houle, niveau, qualité d'eau et signalements récents), `export_surfrider_report` et `log_surf_session` (`source: "mcp"`, validé par `sessionInputSchema`).
- **Sécurité** : lecture publique, écriture protégée par `Authorization: Bearer <MCP_API_KEY>` (comparaison à temps constant), confirmation humaine en deux temps par jeton HMAC-SHA256 lié au payload (TTL 15 min, anti-rejeu), limitation de débit (429) et assainissement anti-injection de prompt.

Brancher Claude Code :

```bash
claude mcp add --transport http line-up https://nuitdelinfo-2026.vercel.app/api/mcp \
  --header "Authorization: Bearer <MCP_API_KEY>"
```

Gemini CLI (`~/.gemini/settings.json`) :

```json
{
  "mcpServers": {
    "line-up": {
      "httpUrl": "https://nuitdelinfo-2026.vercel.app/api/mcp",
      "headers": { "Authorization": "Bearer <MCP_API_KEY>" }
    }
  }
}
```

Documentation complète (y compris Claude Desktop et dialogue de démo) : [docs/MCP.md](docs/MCP.md) ; brief du rôle : [docs/prompts/05-serveur-mcp.md](docs/prompts/05-serveur-mcp.md).

### Salvia « GreenSkill » : éco-conception

Une skill Claude `/greenskill-analyser` détecte et corrige les anti-patterns énergivores de notre propre code, avec des mesures avant/après. Elle se déclenche aussi sur « réduis la consommation de… » ou « éco-conception ». État : **en place**.

- Déroulé : délimiter le périmètre, scanner, relire chaque piste, classer par impact, proposer, corriger avec accord, relancer les tests, mesurer avant/après, consigner.
- Une fiche par famille d'anti-patterns, adaptée à notre code : réseau et I/O (Open-Meteo sans cache, appels en boucle, N+1), CPU et mémoire (concaténation, export chargé en mémoire), front (composants client évitables, timers non nettoyés, images, bundle), données (requêtes sans limite, payloads).
- Scanner statique sans dépendance, avec 12 règles et une sortie JSON : `node .claude/skills/greenskill-analyser/scripts/scan.mjs src`. Il est couvert par 19 tests.
- Même déroulé côté Gemini : `/greenskill`.

Premier passage sur `src/` (78 fichiers) : 2 pistes, deux `SELECT *` qui s'avèrent justifiés à la relecture, donc aucune correction à faire. Les choix sobres de la fiche Équipement sont mesurés : JSON produits réduits de 383 Ko à 19 Ko, image du vélo servie en 10 Ko au lieu de 1,68 Mo, IA appelée seulement au clic. Correction appliquée et mesurée : le classement de la qualité d'eau du tableau de bord demandait la météo spot par spot (8 requêtes Open-Meteo) ; il passe par l'appel groupé de l'accueil (2 requêtes). Le journal des corrections est dans [docs/GREENSKILL.md](docs/GREENSKILL.md).

Brief du rôle : [docs/prompts/07-greenskill-et-qualite-du-code.md](docs/prompts/07-greenskill-et-qualite-du-code.md).

### CGI « All in sur l'expérience utilisateur » : casino et IA

Chaque spot affiche ses cotes du jour, commentées par un croupier IA qui peut bluffer ; chaque fiche rapporte des jetons, qui ouvrent des paquets de cartes à collectionner (faits sourcés sur les spots, la faune et la pollution, probabilités affichées avant chaque tirage, aucun argent réel). Les cartes ont un cadre selon la rareté, une illustration par catégorie et une inclinaison 3D au survol. État : **en place** pour les cotes sur la page spot, la collection, les jetons et la roulette. Références bonus au thème : page 404 « Rien ne va plus », sons de jetons, de cartes et de jackpot (coupables), roulette du spot du jour.

Brief du rôle : [docs/prompts/06-casino-spot-odds-et-cartes.md](docs/prompts/06-casino-spot-odds-et-cartes.md).

_Section complétée par le propriétaire du périmètre._

### BGH « Data Detective » : traçabilité et anomalies

Le score de qualité de l'eau affiché sur un spot est traçable : sessions utilisées, règle de calcul en clair, date du calcul. On peut simuler des anomalies (doublons, météo manquante, incohérences) et consigner la décision prise. État : **en place**. Le score est pondéré par la récence, les doublons et relevés incohérents sont exclus, et le panneau `<TrustPanel spotId />` montre les fiches utilisées, le résultat avant/après chaque anomalie et le journal des décisions. Il est affiché sur chaque page spot, et le classement du tableau de bord mène à une page de preuve par spot (`/dashboard/qualite/[spotId]`). Pour la démo, prendre Lacanau Plage Nord : avec les données de démo, 4 spots sur 8 n'ont pas assez de fiches pour un score.

Brief du rôle : [docs/prompts/04-donnees-surfrider-et-data-detective.md](docs/prompts/04-donnees-surfrider-et-data-detective.md).

_Section complétée par le propriétaire du périmètre._

### Decathlon « Description Produit Caméléon »

La page produit change d'interface, de ton et d'indicateurs selon l'article consulté. État : **en place** sur `/equipement`, les quatre niveaux du défi.

1. **Interface à géométrie variable.** Un moteur de règles typé choisit le profil de la fiche d'après la nature, le prix et le niveau de l'article : ordre des sections, ton, indicateurs, action principale. Les chaussettes ont une fiche express, le vélo gravel une fiche technique avec géométrie et comparateur de tailles, la combinaison une fiche selon l'eau du spot, la crème solaire une fiche « impact milieu ». Un nouvel article trouve son profil sans code.
2. **Écosystème.** Avec `?spot=`, la combinaison conseille une épaisseur d'après la température de l'eau du jour, et la crème solaire affiche la part des fiches du spot qui en déclarent une.
3. **Accessibilité.** Lecture simplifiée (résumé FALC rédigé pour chaque article), taille du texte réglable, contraste élevé, synthèse audio de la fiche (« Écouter la fiche », voix française du navigateur), navigation au clavier.
4. **IA contextuelle.** Les avis sont triés et résumés selon le niveau et l'usage du lecteur, et on peut poser une question sur la fiche. Gemini n'est appelé qu'au clic ; sans clé, le tri se fait par règles et la recherche par mots-clés.

Les deux produits du défi (chaussettes, vélo gravel) utilisent les vraies données Decathlon. La combinaison en caoutchouc naturel et la crème solaire minérale sont des fiches d'exemple rédigées par l'équipe, et les avis sont écrits pour la démo. C'est indiqué sur la page.

Brief du rôle : [docs/prompts/08-equipement-cameleon.md](docs/prompts/08-equipement-cameleon.md).

### Toyota « Développez façon TPS » : usine logicielle

Qualité construite à chaque commit : TypeScript strict, ESLint strict, tests Vitest avec couverture LCOV, CI GitHub Actions, hook pre-push, SonarCloud et Quality Gate obligatoire sur `main`, commits réguliers de toute l'équipe. État : **en place**. CI, hook pre-push, déploiement automatique et workflow TPS Challenge (scan SonarCloud, organisation `leclownbozo-set`) tournent à chaque push sur `main`. Au scan de 03h17 : 0 bug, 0 vulnérabilité, 0 code smell, 1,5 % de duplication, mais Quality Gate rouge sur la couverture du nouveau code (47 % pour un seuil de 80 %). Les tests de rendu ajoutés ensuite portent la couverture des lignes à 80 % (457 tests).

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
