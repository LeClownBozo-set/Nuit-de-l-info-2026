# Personne 5 : Serveur MCP

- **Défi porté :** Cyberg « IA qu'à demander »
- **IA conseillée :** Claude
- **Fichiers dont tu es propriétaire :** `src/app/api/mcp/**, src/lib/mcp/**, docs/MCP.md`

Endpoint MCP en HTTP sur Vercel : 5 outils dont l'enregistrement d'une session en langage naturel, auth, validation, confirmation, anti prompt-injection, README de connexion.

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

# Mon rôle : personne 5, défi Cyberg « IA qu'à demander » : serveur MCP branché sur notre site
Mon périmètre : src/app/api/mcp/**, src/lib/mcp/**, docs/MCP.md
Doc : https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro

## Exigences du défi
Un serveur MCP connecté au site, au moins 3 tools qui utilisent le site (dont un qui AGIT), des noms et descriptions de tools clairs, et un README pour brancher un client MCP.
Bonus : transport HTTP en ligne, sécurité (auth, validation des entrées, confirmation avant une action sensible, protection contre le prompt injection), et un usage inattendu, utile ou drôle.
Évaluation : intégration au site, utilité des tools, sécurité, effet « waouh » de la démo.

## Implémentation
- Transport Streamable HTTP dans une route Next.js /api/mcp (package mcp-handler de Vercel, ou @modelcontextprotocol/sdk directement), déployée sur l'URL Vercel.
- Tous les tools appellent src/lib/data. Aucune logique dupliquée.
- Tools :
  1. list_spots : spots avec ville et score d'eau.
  2. get_spot_conditions(spot) : houle, marée, vent, température de l'eau, plus les derniers signalements de pollution et symptômes. Accepter un nom approximatif (« la gravière »).
  3. log_surf_session(...) : enregistre un débrief dicté en langage naturel. Validation par le schéma Zod partagé src/lib/validation/session.ts (personne 3), source 'mcp'. EN DEUX TEMPS : un premier appel sans confirm=true renvoie un récapitulatif et un jeton de confirmation, l'écriture ne se fait qu'au second appel avec ce jeton.
  4. export_surfrider_report(zone, période) : synthèse statistique (heures d'exposition, part hors saison, symptômes, produits, déchets).
  5. Pour l'effet « waouh » : where_should_i_surf(position, niveau) croise conditions et score d'eau et répond « va à X, évite Y : 3 fiches signalent des gastros après la pluie ».
- Sécurité :
  - auth Bearer avec MCP_API_KEY en variable d'env pour les tools d'écriture, lecture publique ;
  - Zod sur toutes les entrées ;
  - limitation du débit en mémoire ;
  - les champs texte libres (notes, noms) sont traités comme des DONNÉES, échappés, tronqués et jamais réinjectés comme des instructions ; le marquer dans les descriptions des tools ;
  - messages d'erreur sans fuite d'informations internes.
- docs/MCP.md, avec une copie dans le README : configuration de Claude Desktop, Claude Code (claude mcp add --transport http …) et Gemini CLI (bloc mcpServers dans ~/.gemini/settings.json). Exemple de dialogue de démo : « Je sors de l'eau à Hossegor, 1 h 30, une vingtaine de baigneurs, 2 bateaux de pêche, j'avais de la crème solaire, j'ai vu 3 bouteilles plastique » → session enregistrée après confirmation.
- Tests Vitest des handlers de tools (appel direct des fonctions, pas besoin de réseau).

Commence par list_spots et get_spot_conditions sur les mocks, puis log_surf_session dès que le schéma Zod de la personne 3 est poussé.
