# Personne 8 : Équipement caméléon

- **Défi porté :** Decathlon Smart description
- **IA conseillée :** Gemini ou Claude
- **Fichiers dont tu es propriétaire :** `src/app/equipement/**, src/components/product/**, src/data/products/**`

Sous-page produit qui change d'interface, de ton et d'indicateurs selon l'article : chaussettes et vélo Gravel officiels, plus combinaison et crème solaire minérale côté Surfrider. Renfort casino si on lâche Decathlon.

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

# Mon rôle : personne 8, défi Decathlon « Description Produit Caméléon (Smart description) »
Mon périmètre : src/app/equipement/**, src/components/product/**, src/data/products/**
⚠️ Si l'équipe doit se limiter à 5 défis, on lâche celui-ci et je passe en renfort sur le casino (personne 6). Vérifier avec le lead avant de commencer.

## Exigences du défi
Une sous-page de description produit qui adapte DYNAMIQUEMENT son interface, son ton et ses fonctionnalités selon la nature de l'article. Base : https://github.com/Weamix/nuit_info_2026_decathlon_smart_description (chaussettes.json et velo.json, qu'on peut enrichir avec d'autres équipements).
Niveaux validés progressivement :
1. Interface à géométrie variable (le cœur).
2. Créativité UX et écosystème sportif.
3. Accessibilité augmentée et inclusivité (bonus).
4. Personnalisation et IA contextuelle (bonus) : API LLM ou moteur intelligent, tri des avis. « Allez au-delà du simple chatbot ! »

## Implémentation
1. Données : télécharger les deux JSON (environ 200 ko chacun), n'en garder que les champs utiles dans src/data/products/ (le payload compte pour GreenSkill), puis ajouter 2 produits du monde Surfrider rédigés à la main au même format : une combinaison néoprène (épaisseur, néoprène pétrolier ou alternative type caoutchouc naturel, durabilité) et une crème solaire minérale sans filtres chimiques (filtres minéraux, absence d'oxybenzone et d'octinoxate, impact sur l'eau).
2. Niveau 1 : un profil d'interface par catégorie, sélectionné par un moteur de règles typé (src/components/product/profiles.ts, testé) qui change la mise en page, les indicateurs techniques, le ton et les actions.
   - Chaussettes : achat rapide, guide des tailles, ton simple.
   - Vélo Gravel : fiche technique riche, géométrie, comparateur, ton expert.
   - Combinaison : épaisseur selon la température de l'eau.
   - Crème solaire : impact sur le milieu en premier, ton engagé.
3. Niveau 2, l'écosystème sportif : accès depuis chaque page spot (« Équipement et protection du milieu »). La combinaison recommande une épaisseur selon seaTempC du spot (Conditions de la personne 2). La crème solaire est reliée aux produits déclarés dans les fiches post-session : « 62 % des surfeurs de ce spot déclarent une crème solaire, voici l'alternative ».
4. Niveau 3 : mode lecture simplifiée (FALC), taille de texte réglable, contraste élevé, navigation au clavier, textes alternatifs, conformité RGAA de base.
5. Niveau 4 (src/lib/ai.ts → Gemini) : tri et synthèse des avis selon le profil (débutant ou expert, usage), points forts et points faibles extraits des avis, questions-réponses contextualisées sur la fiche. Repli sans IA : tri par mots-clés.
Tests Vitest sur le moteur de profils et la normalisation des données.
