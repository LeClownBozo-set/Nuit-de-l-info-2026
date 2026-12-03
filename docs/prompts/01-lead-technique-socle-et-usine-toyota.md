# Personne 1 : Lead technique, socle et usine Toyota

- **Défi porté :** Toyota (TPS)
- **IA conseillée :** Claude
- **Fichiers dont tu es propriétaire :** `package.json, configs, AGENTS.md, CLAUDE.md, GEMINI.md, src/lib/types.ts, src/lib/data/**, src/lib/mocks/**, src/lib/ai.ts, src/app/layout.tsx, .github/**`

Monte le projet, fixe le contrat de données, branche SonarCloud et Vercel, puis relit et merge les PR toute la nuit en gardant le Quality Gate vert.

> **Mode d'emploi :** copie TOUT ce qui suit le trait (contexte commun et ton rôle) et colle-le comme premier message dans ton IA, lancée à la racine du repo.

---

# Contexte commun : équipe « Nuit du Goon », Nuit de l'Info 2026 (jeu. 3 → ven. 4 déc., 16h39 → 08h01)
Repo public : https://github.com/Z3phyr1s/Nuit-du-goon-2026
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
Spot { id, name, city, lat, lon, webcamUrl? }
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

---

# Mon rôle : personne 1, lead technique, socle et usine logicielle (défi Toyota)
Je suis le point de passage de toute l'équipe. Mon travail débloque les 7 autres : la première heure est critique.

## Étape 1 (objectif : 45 min, avant 21h) : socle poussé sur main
- Créer le projet Next.js (App Router, TypeScript strict, Tailwind, ESLint) à la racine du repo. Ajouter Vitest + @vitest/coverage-v8 à la même version, avec le script "test": "vitest run". Ajouter Zod.
- Créer AGENTS.md avec le contexte commun (copié tel quel), puis CLAUDE.md contenant "@AGENTS.md" et GEMINI.md qui renvoie vers AGENTS.md.
- Créer src/lib/types.ts conforme au contrat (Spot, SurfSession, Product, WasteType, Symptom, Conditions, SpotStats, et AuditDecision pour le Data Detective : { id, spotId, anomaly, choice: 'accept'|'keep-to-verify', reason, at }).
- Créer src/lib/mocks/ avec 8 vrais spots de la côte atlantique (Biarritz Côte des Basques, Anglet Les Cavaliers, Hossegor La Gravière, Seignosse Les Estagnots, Lacanau Centrale, Guéthary Parlementia, La Torche, Lacanau Nord) et leurs coordonnées réelles, plus une soixantaine de sessions réalistes sur 3 mois.
- Créer src/lib/data/ : implémentation en mémoire basée sur les mocks, derrière une interface. Si DATABASE_URL est défini, utiliser Postgres (Neon via Vercel) avec Drizzle. Brancher la DB plus tard, sans bloquer les autres.
- Créer src/lib/ai.ts : helper askGemini(prompt, { json?: boolean }) via @google/genai, avec timeout, repli null si pas de clé, et un mock pour les tests.
- Créer le layout et la navigation : Spots (/), Débrief (/session/new), Données Surfrider (/dashboard), Collection (/collection), Équipement (/equipement), plus des pages vides pour chaque route afin que chacun ait son point d'entrée.
- Écrire les tests de src/lib/data, puis commit et push sur main.

## Étape 2 : usine Toyota (en parallèle, ou juste après)
Suivre https://github.com/Haingue/nuitdelinfo2026 :
1. SonarCloud : me connecter avec GitHub, importer le repo et noter la clé d'organisation.
2. Ouvrir l'issue d'inscription https://github.com/Haingue/nuitdelinfo2026/issues/new?template=inscription.yml (nom d'équipe, URL du repo, clé d'organisation).
3. Copier le workflow généré dans .github/workflows/ SANS AUCUNE MODIFICATION (sinon disqualification).
4. Créer un token SonarCloud et l'ajouter en secret GitHub sous le nom SONAR_TOKEN.
5. Protéger main : PR obligatoire, check Quality Gate requis. Ajouter les 7 coéquipiers comme collaborateurs.
6. Ne jamais exclure de fichiers du scan SonarCloud.
Barème : Gate vert 20, maintenabilité A 15, sécurité A 10, couverture ≥ 60 % 10, aucune vulnérabilité de dépendance 5, pente de progression 20, gates rouges ramenés au vert 10, régularité des commits 10. Bonus +5 si aucun gate rouge ne dure plus de 30 min. Malus −5 si le dernier scan régresse, −10 si le gate est rouge à la fin.

## Étape 3 : déploiement
Projet Vercel relié au repo, variables GEMINI_API_KEY, DATABASE_URL et MCP_API_KEY. Vérifier que l'URL de prod fonctionne.

## Toute la nuit
- Relire et merger les PR des autres (petites et fréquentes), arbitrer les changements du contrat de types, garder npm audit propre.
- Surveiller le leaderboard https://haingue.github.io/nuitdelinfo2026/ et réparer tout gate rouge en moins de 30 min.
- 07h00 : gel des features. Le dernier commit doit améliorer ou maintenir le score.
Aide-moi d'abord à faire l'étape 1 le plus vite possible.
