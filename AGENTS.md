# Contexte commun : équipe « Epi&CoAuthoredByClodeOpus5.5 », Nuit de l'Info 2026 (jeu. 3 → ven. 4 déc., 16h39 → 08h01)
Repo public : https://github.com/LeClownBozo-set/Nuit-de-l-info-2026
On est 8 et chacun travaille avec son IA sur un périmètre différent. Ne modifie JAMAIS les fichiers d'un autre périmètre sans me le dire.

## Sujet national (sujet n°3, porté par Surfrider Foundation Europe)
« Créez une application qui accompagne les surfeur·euse·s dans leur pratique tout en remontant des données utiles à l'association Surfrider. »
Pourquoi : otites, gastro-entérites et irritations touchent un tiers des surfeurs. La surveillance européenne des eaux n'est faite qu'en été. Surfrider veut une surveillance toute l'année et a besoin de données sur la fréquence de pratique, le temps d'exposition et les observations sur le milieu.
Les trois enjeux :
1. Motiver à utiliser l'appli à CHAQUE session : avant la session, agréger houle, marée, vent, fond, webcams (les surfeurs consultent déjà ces infos).
2. Remplacer la fiche papier post-session, aujourd'hui fastidieuse, par une saisie rapide et engageante.
3. Visualiser et exporter les données pour l'expertise et le plaidoyer européen de Surfrider.
Données suivies par Surfrider : ville, spot, nom du waterman, date, heure de début et de fin de baignade, durée (hh:mm). Fréquentation : nombre de baigneurs, de pratiquants nautiques, de bateaux de pêche, de loisir et à voile. Produits utilisés dans la journée : crème solaire, parfum/déodorant, crème hydratante, maquillage, essence, cigarette, engrais/pesticides, peintures, autre. Pollution et déchets visibles. On peut en ajouter, par exemple les symptômes : otite, gastro, irritation.
Cible : surfeurs réguliers (plusieurs fois par mois, toute l'année), très connectés. Il n'existe aujourd'hui aucun suivi après la session comparable à ce qu'on trouve pour le running ou le vélo.

## Défis visés (chacun est INTÉGRÉ à l'appli, jamais un projet à part)
- Cyberg « IA qu'à demander » : serveur MCP branché sur l'appli.
- Salvia « GreenSkill » : skill IA d'éco-conception appliqué à notre code.
- CGI « All in sur l'expérience utilisateur » : mécanique casino et IA au cœur de l'appli.
- BGH « Data Detective » : traçabilité et simulation d'anomalies sur une donnée affichée.
- Decathlon « Description Produit Caméléon » : page produit qui change selon l'article.
- Toyota « Développez façon TPS » : qualité SonarCloud, couverture de tests, commits réguliers.

## Stack imposée (ne pas en changer)
- Next.js (dernière version stable, App Router) + TypeScript strict + Tailwind, en un seul projet à la racine du repo.
- Tests : Vitest + @vitest/coverage-v8 (même version). Couverture visée ≥ 60 % (Toyota). Toute logique que tu écris a son fichier *.test.ts à côté. Mets la logique dans des fonctions pures de src/lib/** et garde les composants minces.
- Données : la seule porte d'accès est src/lib/data/ (fournie par la personne 1). En attendant, code contre les types de src/lib/types.ts et les mocks de src/lib/mocks/.
- IA côté serveur : API Gemini via @google/genai, avec la clé GEMINI_API_KEY en variable d'environnement, jamais dans le code. Passe par le helper commun src/lib/ai.ts. Prévois TOUJOURS un repli sans IA si la clé manque ou si l'appel échoue.
- Houle et météo : Open-Meteo (Marine API et Forecast API, sans clé), avec cache obligatoire (GreenSkill).
- Hébergement : Vercel. Le règlement exige une URL publique permanente.

## Contrat de données (src/lib/types.ts). Toute modification passe par la personne 1.
Spot { id, name, city, lat, lon, webcamUrl?, seabed?: 'sable'|'roche'|'sable-roche' }
SurfSession { id, spotId, waterman, practice: 'surf'|'bodyboard'|'kitesurf'|'windsurf'|'paddle'|'nage'|'autre', date: 'YYYY-MM-DD', startTime: 'HH:mm', endTime: 'HH:mm', durationMin, crowd: { bathers, practitioners, fishingBoats, leisureBoats, sailBoats }, products: Product[], waste: { type: WasteType, count }[], symptoms: Symptom[], notes?, source: 'form'|'mcp'|'import', createdAt }
Conditions { spotId, at, waveHeightM, wavePeriodS, waveDirDeg, windKmh, windDirDeg, seaTempC?, tide?: { nextHigh, nextLow }, rainMm24h }
SpotStats { spotId, sessionsCount, lastReportAt, waterQualityScore (0-100), avgCrowd, topProducts, topWaste, provenance: { sessionIds, rule, computedAt } }
Fonctions de src/lib/data : listSpots(), getSpot(id), getConditions(spotId), createSession(input), listSessions(filter), getSpotStats(spotId), exportSessions(filter, 'csv'|'json').
Validation des sessions : schéma Zod partagé dans src/lib/validation/session.ts, utilisé par le formulaire ET par le MCP.

## Règles Git (Toyota note la régularité et la qualité)
- Une branche par personne (feat/NOM-DU-PERIMETRE), puis PR vers main. main est protégée : le Quality Gate SonarCloud doit être vert pour merger.
- Petits commits, au moins un toutes les 30 à 45 min, avec des préfixes clairs : feat:, fix:, test:, refactor:, docs:. Pas de méga-commit à 6h du matin.
- Avant chaque push : npm run lint && npm test. Aucun secret commité (.env* est dans .gitignore).
- Pas de any, pas de console.log, pas de code mort ni de duplication : SonarCloud note la maintenabilité et la sécurité.
- Textes de l'interface en français, accessibles (contraste, labels, navigation au clavier), mobile d'abord.

## Ce que j'attends de toi, l'IA
1. Lis le repo (README, AGENTS.md, src/lib/types.ts) et mon rôle ci-dessous.
2. Propose un plan court en étapes de 30 à 45 min, chacune livrable, testée et commitée.
3. Code étape par étape. Après chaque étape, donne-moi le message de commit à utiliser.
4. Avant toute décision qui touche un autre périmètre, demande-moi.

## Carte des périmètres (qui possède quels fichiers)
| Rôle | Fichiers |
|---|---|
| 1 Lead | package.json, configs, AGENTS.md, src/lib/types.ts, src/lib/labels.ts, src/lib/data/**, src/lib/mocks/**, src/lib/ai.ts, src/app/layout.tsx, src/app/globals.css, src/app/error.tsx, src/app/loading.tsx, src/app/manifest.ts, src/app/robots.ts, src/app/sitemap.ts, src/app/icon.svg, src/app/api/health/**, src/lib/site.ts, src/lib/health.ts, src/lib/security-headers.ts, next.config.ts, .github/** |
| 2 Pré-session | src/app/page.tsx, src/app/spots/**, src/components/spots/**, src/lib/conditions/** |
| 3 Post-session | src/app/session/**, src/components/session/**, src/lib/validation/**, src/app/api/sessions/** |
| 4 Données / Data Detective | src/app/dashboard/**, src/app/api/export/**, src/lib/stats/**, src/components/trust/** |
| 5 MCP | src/app/api/mcp/**, src/lib/mcp/**, docs/MCP.md |
| 6 Casino | src/lib/casino/**, src/components/casino/**, src/app/collection/**, src/app/not-found.tsx, public/sounds/** |
| 7 GreenSkill | .claude/skills/greenskill-analyser/**, .gemini/commands/**, docs/GREENSKILL.md, scripts/** |
| 8 Équipement | src/app/equipement/**, src/components/product/**, src/data/products/** |

## Règles Next.js du projet (Next 16.5)
- `cacheComponents` est DÉSACTIVÉ dans next.config.ts : ne pas le réactiver, ne pas utiliser `"use cache"`.
- Une page qui lit des données vivantes (store, sessions, stats, conditions) exporte `export const dynamic = 'force-dynamic';`.
- `params` et `searchParams` sont des Promise : `const { id } = await params;`. Types globaux `PageProps<'/route/[id]'>` et `LayoutProps<'/'>` (générés par `next typegen`, lancé par `npm run typecheck`).
- Cache réseau : `fetch(url, { next: { revalidate: 1800 } })`.
- Avant d'écrire du code Next, consulter `node_modules/next/dist/docs/` en cas de doute.

## Points de raccordement entre rôles (signatures à conserver)
- `fetchConditions(spot, now?)` dans src/lib/conditions/index.ts (personne 2), appelé par src/lib/data.
- `computeSpotStats(spotId, sessions, conditions, now?)` dans src/lib/stats/index.ts (personne 4), appelé par src/lib/data.
- `<SpotOdds spotId />` dans src/components/casino/SpotOdds.tsx (personne 6), affiché par la page spot.
- `<TrustPanel spotId />` dans src/components/trust/TrustPanel.tsx (personne 4), affiché par la page spot.
- `awardTokens(session)` dans src/lib/casino/tokens.ts (personne 6), appelé après l'envoi d'une fiche.
- `sessionInputSchema` dans src/lib/validation/session.ts (personne 3), utilisé par l'API et le MCP.

## Commandes
- `npm run dev` : serveur local
- `npm test` : tests Vitest ; `npm run test:coverage` : couverture (LCOV dans coverage/)
- `npm run lint` ; `npm run typecheck` ; `npm run build`
- Vérification complète avant push : `npm run check`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
