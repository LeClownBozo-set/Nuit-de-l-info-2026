# Personne 4 : Données Surfrider et Data Detective

- **Défi porté :** BGH Data Detective
- **IA conseillée :** Claude ou Gemini
- **Fichiers dont tu es propriétaire :** `src/app/dashboard/**, src/app/api/export/**, src/lib/stats/**, src/components/trust/**`

Tableau de bord et export CSV/JSON pour Surfrider, règle du score de qualité d'eau, et panneau « Vérifier ce chiffre » avec simulateur d'anomalies et journal de décisions.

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

# Mon rôle : personne 4, données Surfrider (sujet national, enjeu 3) + défi BGH « Data Detective : peut-on faire confiance à ce résultat ? »
Mon périmètre : src/app/dashboard/**, src/app/api/export/**, src/lib/stats/**, src/components/trust/**

## A. Le chiffre clé : score de qualité de l'eau d'un spot (src/lib/stats/waterQuality.ts)
Fonction PURE computeSpotStats(sessions, conditions) qui renvoie SpotStats avec une provenance complète (ids des sessions utilisées, règle écrite en clair, date de calcul).
Règle (à documenter et tester) : on part de 100 et on retire des points selon les déchets signalés sur 14 jours, les symptômes signalés (le plus lourd), la pluie sur 24 h (ruissellement), la densité de produits chimiques déclarés et la fréquentation. Les sessions récentes pèsent plus. Moins de 3 fiches donne « données insuffisantes », pas un score. Couverture de tests proche de 100 %.

## B. /dashboard pour Surfrider
- Filtres : zone/ville, spot, période, pratique.
- Indicateurs : nombre de sessions, heures d'exposition cumulées (l'argument clé du plaidoyer), part des sessions HORS saison estivale (montre que la surveillance d'été ne suffit pas), symptômes par mois, produits les plus fréquents, déchets.
- Graphes Recharts sobres, chaque titre énonce la conclusion.
- Export : GET /api/export?format=csv|json&filters…, en STREAMING (pas de JSON.stringify d'un énorme tableau ; c'est audité par GreenSkill). Colonnes alignées sur la fiche papier Surfrider.

## C. Défi Data Detective (BGH) : TrustPanel sur le score de qualité d'eau, affiché dans la page spot
Attendus exacts du défi, qui permettent à l'utilisateur de :
1. Voir les données source et la règle de calcul : liste des fiches utilisées (date, waterman anonymisé, éléments qui comptent), règle en clair, date du dernier relevé, conditions météo utilisées.
2. Rejouer un cas d'incohérence et comparer le résultat initial et le résultat corrigé, côte à côte (avant → après, avec l'écart en points). Trois cas au minimum :
   - fiche soumise en double (même waterman, même spot, même créneau) : détection automatique et dédoublonnage ;
   - donnée météo manquante (pluie 24 h absente) : montrer l'effet et la stratégie de repli ;
   - relevé incohérent (durée négative, 400 bateaux…) : détection et exclusion.
3. Accepter la correction proposée, OU laisser l'anomalie « à vérifier » avec un motif. Le choix et le motif restent consultables : journal des AuditDecision persistant via src/lib/data, affiché sous le panneau.
Critères du jury : intégration au projet national, clarté de la preuve, justesse de l'effet montré, décision utilisateur et sa traçabilité. Un seul résultat et un seul contrôle suffisent, mais il faut qu'ils soient impeccables.
La détection d'anomalies (src/lib/stats/anomalies.ts) est en fonctions pures testées. Elle sert aussi d'outil de vérification au MCP (personne 5).
