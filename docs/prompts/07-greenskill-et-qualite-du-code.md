# Personne 7 : GreenSkill et qualité du code

- **Défi porté :** Salvia GreenSkill (+ couverture Toyota)
- **IA conseillée :** Claude (obligatoire)
- **Fichiers dont tu es propriétaire :** `.claude/skills/greenskill-analyser/**, .gemini/commands/**, docs/GREENSKILL.md, tests transverses`

Skill Claude /greenskill-analyser qui détecte et corrige les anti-patterns énergivores de notre code, appliqué pendant la nuit avec des mesures avant/après. Garant de la couverture ≥ 60 %.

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

# Mon rôle : personne 7, défi Salvia « GreenSkill » + garant de la qualité et de la couverture (Toyota)
Mon périmètre : .claude/skills/greenskill-analyser/**, .gemini/commands/**, docs/GREENSKILL.md, plus des tests ajoutés dans les dossiers des autres (en les prévenant).

## Exigence du défi GreenSkill
Livrer un skill IA (un ensemble de fichiers d'instructions que Claude active à la demande) qui DÉTECTE et CORRIGE le code qui sur-consomme de la mémoire, du CPU ou des entrées/sorties : concaténation dans une boucle, appels répétés à un web service dans une boucle, etc. Le skill doit cibler le code écrit pour le sujet national. Déclencheurs d'exemple : « réduis la consommation de [...] » ou « /greenskill-analyser ».

## Implémentation
1. .claude/skills/greenskill-analyser/SKILL.md : frontmatter name/description bien rédigé (la description déclenche le skill sur « réduis la consommation », « éco-conception », « green », « /greenskill-analyser »). Le workflow : délimiter le périmètre → scanner → classer par impact → proposer → appliquer les corrections avec l'accord de l'utilisateur → relancer les tests → mesurer avant/après → écrire le rapport.
2. references/ : un fichier par famille d'anti-patterns, adaptés à TypeScript, Next.js et React, chacun avec la détection (motif, recherche grep), un mauvais et un bon exemple, et la mesure à faire :
   - réseau et I/O : fetch dans une boucle, appels Open-Meteo non mis en cache ou sans revalidate, polling au lieu de cache, N+1 sur la DB, absence de batch ;
   - CPU et mémoire : concaténation dans une boucle, JSON.stringify ou parse de gros tableaux (passer en streaming pour l'export), tri ou filtre recalculé à chaque rendu, regex recréée dans la boucle ;
   - front : re-rendus inutiles (dépendances de useEffect, absence de memo), setInterval ou listeners non nettoyés (fuites mémoire), images non optimisées (next/image), bibliothèques trop lourdes dans le bundle, composants client qui pourraient être côté serveur ;
   - données : requêtes qui sélectionnent tout, absence de pagination, payloads d'API trop gros.
3. scripts/ (optionnel mais fort) : un petit script Node qui fait un premier passage statique (motifs connus) et sort un JSON que le skill lit, pour plus de rapidité et de reproductibilité. Tests Vitest dessus.
4. Compatibilité Gemini (bonus, la moitié de l'équipe est sous Gemini) : .gemini/commands/greenskill.toml qui pointe vers les mêmes références.
5. APPLIQUER le skill sur notre repo plusieurs fois dans la nuit (vers 01h, 04h et 06h). Pour chaque correction réelle, docs/GREENSKILL.md note le fichier, l'anti-pattern, la correction, et la mesure avant/après (nombre d'appels API par page, taille du bundle, temps ou taille de l'export, mémoire). C'est la preuve du défi, qu'on recopie aussi dans le README.

## En parallèle : garant de la couverture (Toyota, ≥ 60 %)
Surveiller la couverture SonarCloud et le leaderboard, écrire les tests qui manquent dans src/lib/** (logique pure en priorité) et signaler les code smells SonarCloud aux personnes concernées.
