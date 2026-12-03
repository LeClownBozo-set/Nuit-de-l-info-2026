# Personne 2 : Pré-session : spots et conditions

- **Défi porté :** Sujet national
- **IA conseillée :** Gemini ou Claude
- **Fichiers dont tu es propriétaire :** `src/app/page.tsx, src/app/spots/**, src/components/spots/**, src/lib/conditions/**`

La raison d'ouvrir l'appli avant de surfer : liste et carte des spots, houle, marée, vent, température de l'eau, webcams et alertes pollution récentes.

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

# Mon rôle : personne 2, pré-session (sujet national, enjeu 1 : donner envie d'ouvrir l'appli avant chaque session)
Mon périmètre : src/app/page.tsx, src/app/spots/**, src/components/spots/**, src/lib/conditions/**

## À construire
1. Accueil (/) : la liste des spots avec, pour chacun, un résumé « ça rentre ? » (hauteur et période de houle, vent, marée montante ou descendante) et un badge de qualité de l'eau (waterQualityScore de getSpotStats, calculé par la personne 4 ; utiliser le mock en attendant). Carte Leaflet + tuiles OpenStreetMap en option si le temps le permet.
2. src/lib/conditions/openMeteo.ts : récupérer les données d'Open-Meteo Marine (https://marine-api.open-meteo.com/v1/marine : wave_height, wave_period, wave_direction, sea_surface_temperature, sea_level_height_msl pour la marée) et d'Open-Meteo Forecast (wind_speed_10m, wind_direction_10m, precipitation). Les transformer en type Conditions. Calculer nextHigh et nextLow à partir de sea_level_height_msl.
   - CACHE OBLIGATOIRE : fetch avec revalidate 1800 s et regroupement des spots proches. Un seul appel par spot et par demi-heure, jamais un appel par rendu. Le défi GreenSkill sera audité là-dessus.
   - Fonctions pures testées : parsing, calcul de marée, score « ça rentre » de 0 à 5.
3. Page spot (/spots/[id]) : conditions détaillées sur les prochaines heures (petit graphe houle et vent), lien webcam, derniers signalements (déchets, symptômes) tirés de listSessions, et un gros bouton « Je sors de l'eau → débrief en 30 s » vers /session/new?spot=ID.
   Réserver dans la page des emplacements pour les autres : un composant SpotOdds (personne 6, casino), un composant TrustPanel autour du score d'eau (personne 4) et un lien « Équipement et protection du milieu » vers /equipement (personne 8). Mettre des composants vides importés depuis leurs dossiers et prévenir les personnes concernées.
4. Mobile d'abord : un surfeur regarde ça sur le parking.

Tests Vitest pour toute la logique de src/lib/conditions (mocker fetch). Commiter à chaque étape.
