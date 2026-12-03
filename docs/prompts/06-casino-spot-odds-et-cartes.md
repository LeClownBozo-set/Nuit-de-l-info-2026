# Personne 6 : Casino, Spot Odds et cartes

- **Défi porté :** CGI « All in sur l'UX »
- **IA conseillée :** Gemini ou Claude
- **Fichiers dont tu es propriétaire :** `src/lib/casino/**, src/components/casino/**, src/app/collection/**, src/app/not-found.tsx, public/sounds/**`

Cotes du spot calculées puis commentées par un croupier IA qui peut bluffer, jetons gagnés à chaque fiche, cartes à collectionner, 404 « Rien ne va plus », sons désactivables.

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

# Mon rôle : personne 6, défi CGI « All in sur l'expérience utilisateur » (casino + IA, au cœur de l'appli)
Mon périmètre : src/lib/casino/**, src/components/casino/**, src/app/collection/**, src/app/not-found.tsx, public/sounds/**

## Exigences du défi
Intégré au projet principal, avec une vraie valeur pour l'utilisateur, au moins une mécanique casino, une composante IA intégrée intelligemment, sans argent réel. Une machine à sous posée dans un coin ne suffit PAS.
Critères, dans l'ordre : pertinence, intégration, mécanique casino, composante IA, qualité de l'expérience, qualité technique. Bonus : +1 point par référence supplémentaire au thème casino, +1 si le site est en ligne.

## Le concept : ta session est une mise, et tes données font gagner la maison Surfrider
1. SpotOdds (composant placé dans la page spot par la personne 2)
   - src/lib/casino/odds.ts (fonctions pures testées) calcule deux probabilités affichées comme des cotes de paris : P(bonnes vagues), à partir de la houle, de la période, du vent et de la marée ; P(risque sanitaire), à partir de la pluie sur 24 h, du score d'eau et des symptômes récents.
   - Croupier IA (src/lib/ai.ts → Gemini) : il reçoit les cotes calculées et rédige un conseil en 2 phrases dans le ton d'un croupier. Une fois sur quatre il BLUFFE (il exagère dans un sens). L'utilisateur choisit « Je suis » ou « Je me couche », puis, au débrief, on révèle si c'était un bluff et ce qui s'est vraiment passé. C'est aussi une leçon de lecture critique de l'IA. Repli sans IA : phrases types.
2. Jetons : awardTokens(session) dans src/lib/casino/tokens.ts, appelé par l'écran post-session de la personne 3. Barème : fiche complète + bonus « fiche hors saison » (c'est la donnée qui manque à Surfrider) + bonus de régularité. Plafond par jour contre le farming, avec des fiches en double = 0 jeton (réutiliser la détection de doublons de la personne 4). Stockage en localStorage par pseudo de waterman.
3. Cartes à collectionner (/collection) : dépenser des jetons pour tirer un booster de cartes Spots / Espèces marines / Alertes pollution, avec des raretés (commune, rare, légendaire) dont les PROBABILITÉS SONT AFFICHÉES (transparence). Animation de retournement, possibilité de collectionner. Chaque carte porte un fait réel et sourcé sur la pollution marine ou l'espèce.
4. Références au thème partout (chaque référence rapporte un point) : jetons, « Faites vos jeux » sur le bouton de débrief, roulette des spots du jour, jackpot quand une collection est complète, et la page 404 « Rien ne va plus : cette vague n'existe pas » dans src/app/not-found.tsx.
5. Effets sonores courts (jetons, carte retournée) DÉSACTIVABLES, coupés par défaut, préférence mémorisée.
Respecter prefers-reduced-motion. Tests Vitest pour les cotes, les jetons et les probabilités de tirage (avec un générateur pseudo-aléatoire à graine).
