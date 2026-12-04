# Conformité au sujet et aux défis

Ce document reprend chaque exigence du sujet national et des défis, et indique où la vérifier dans Line-up. Les liens pointent vers la production : https://nuitdelinfo-2026.vercel.app. Les textes de référence sont le sujet Surfrider (PDF de la Nuit de l'Info) et les pages des défis sur nuitdelinfo.com.

## Sujet national : « Suivre l'activité des surfeurs et l'exposition à leur milieu » (Surfrider)

| Exigence du sujet | Réponse de Line-up | Où la voir |
|---|---|---|
| Motiver à utiliser l'appli à **chaque** session | Bulletin du jour des 8 spots en page d'accueil, jetons gagnés à chaque fiche, cartes à collectionner | `/`, `/collection` |
| Agréger ce que le surfeur consulte déjà : houle, marée, vent, **fond marin**, webcam, météo | Page spot : houle (hauteur, période, direction), vent et orientation, marée (montante ou descendante, horaires), nature du fond (sable, roche), température de l'eau, pluie 24 h, prévision heure par heure, lien webcam. Open-Meteo, avec cache de 30 min | `/spots/hossegor-la-graviere` |
| Remplacer la fiche papier, fastidieuse | Fiche en 4 écrans d'environ 30 s, résumé en direct, file hors ligne, historique. Ouverte depuis la page spot avec le spot déjà choisi | `/session/new`, `/session/history` |
| Données suivies : ville, spot, waterman, date, heure de début et de fin, durée (hh:mm) | Toutes saisies dans la fiche ; la ville se déduit du spot ; la durée est exportée en `hh:mm` | fiche, export CSV |
| Fréquentation : baigneurs, pratiquants, bateaux de pêche, de loisir, à voile | Étape « Fréquentation observée » de la fiche | fiche, export CSV |
| Produits du jour : les 9 produits de la liste, « autre » compris | Étape « Produits utilisés aujourd’hui » | fiche, export CSV |
| Pollution et déchets visibles ; symptômes (otite, gastro, irritation) | Étape « Déchets, symptômes et notes » : déchets par type et nombre, symptômes | fiche, export CSV |
| Visualiser les données pour l'expertise de Surfrider | Tableau de bord filtrable : chiffres clés, part des sessions hors saison estivale (argument du plaidoyer), symptômes par mois, produits, déchets, classement de la qualité d'eau | `/dashboard` |
| Extraire les données | Export CSV (séparateur « ; », ouverture directe dans un tableur) et JSON, mêmes filtres que le tableau de bord, waterman pseudonymisé, envoi en flux | `/api/export?format=csv` |
| Cible : surfeurs réguliers, très connectés | Interface mobile d'abord, manifeste web pour l'ajout à l'écran d'accueil, serveur MCP pour les assistants IA | toutes les pages |

## Cyberg : « IA qu'à demander » (serveur MCP)

| Exigence | Réponse | Où |
|---|---|---|
| Un serveur MCP branché sur le site, pas une démo à part | Route Next.js `/api/mcp` (Streamable HTTP) qui passe par la même couche de données que le site | `src/app/api/mcp`, `src/lib/mcp` |
| Au moins 3 tools qui utilisent vraiment le site, dont un qui agit | 5 tools : `list_spots`, `get_spot_conditions`, `where_should_i_surf`, `export_surfrider_report` (lecture) et `log_surf_session` (écriture d'une fiche) | [docs/MCP.md](MCP.md) |
| Noms et descriptions clairs | Descriptions en français, avec les paramètres et des exemples | `src/lib/mcp/tools.ts` |
| README pour brancher un client | Claude Code, Claude Desktop et Gemini | [docs/MCP.md](MCP.md) |
| Bonus : serveur en ligne | En production sur `https://nuitdelinfo-2026.vercel.app/api/mcp` | |
| Bonus : sécurité | Écriture protégée par jeton Bearer, confirmation en deux temps (jeton HMAC lié au contenu, usage unique), validation Zod partagée avec le formulaire, limitation de débit, champs libres nettoyés contre l'injection de prompt | [docs/MCP.md](MCP.md) |

## Salvia : « GreenSkill »

| Exigence | Réponse | Où |
|---|---|---|
| Un skill au sens de Claude, stocké en fichiers | `.claude/skills/greenskill-analyser/` : `SKILL.md`, fiches par famille d'anti-patterns, scanner statique testé | `.claude/skills/greenskill-analyser` |
| Activé sur « réduire la consommation » ou sur `/greenskill-analyser` | La description du skill liste ces déclencheurs ; équivalent Gemini `/greenskill` | `SKILL.md`, `.gemini/commands` |
| Détecter et corriger les structures du code du sujet national | Scan de `src/`, correction appliquée et mesurée sur le tableau de bord (8 → 2 requêtes Open-Meteo), journal avant/après | [docs/GREENSKILL.md](GREENSKILL.md) |

## CGI : « All in sur l'expérience utilisateur »

| Exigence | Réponse | Où |
|---|---|---|
| Intégré au projet principal, avec une vraie valeur | Les cotes du jour d'un spot résument ses conditions et la qualité de l'eau ; les jetons récompensent chaque fiche envoyée, donc la collecte de données | page spot, `/session/new` |
| Au moins une mécanique de casino | Cotes du spot (page spot) ; roulette, jetons, paquets de cartes avec probabilités affichées et jackpot de collection | page spot, `/collection` |
| Une composante IA bien pensée | Croupier IA (Gemini) qui commente les cotes et peut bluffer, avec repli sans IA | page spot |
| Aucun argent réel | Jetons fictifs, rien ne s'achète ; « Aucun argent réel » est écrit sur la page | `/collection` |
| Bonus : références au thème | Page 404 « Rien ne va plus », sons de jetons, de cartes et de jackpot (coupables), cartes à collectionner | `/une-page-inconnue` |
| Bonus : démo en ligne | Site en production | https://nuitdelinfo-2026.vercel.app |

## BGH : « Data Detective »

Le résultat contrôlé est le **score de qualité de l'eau** d'un spot (0 à 100).

| Exigence | Réponse | Où |
|---|---|---|
| Consulter les données sources ou la règle de calcul | Panneau « Vérifier ce chiffre » : règle en clair, chaque pénalité, fiches utilisées (pseudonymisées), météo utilisée et sa provenance | page spot, `/dashboard/qualite/lacanau-nord` |
| Rejouer un cas d'incohérence et comparer avant et après correction | Trois cas rejouables : doublon, pluie manquante, relevé incohérent, avec le score avant et après et le détail des pénalités qui changent | même panneau |
| Accepter la correction ou laisser l'anomalie à vérifier ; choix et motif consultables | Formulaire de décision (motif obligatoire pour « à vérifier »), journal persistant en base, dernière décision rappelée sur chaque cas | même panneau |

## Decathlon : « Description Produit Caméléon »

| Niveau | Réponse | Où |
|---|---|---|
| 1. Interface à géométrie variable | Moteur de profils : fiche express pour les chaussettes (lots, achat rapide), fiche technique pour le vélo gravel (géométrie, comparateur de tailles, composants) | `/equipement/chaussettes-rs-100`, `/equipement/velo-gravel-grvl-af` |
| 2. Créativité UX et écosystème | Guide des tailles, épaisseur de combinaison selon la température de l'eau du spot, impact de la crème solaire sur l'eau du spot | `/equipement?spot=…` |
| 3. Accessibilité augmentée (bonus) | Lecture simplifiée (FALC), taille du texte, contraste élevé, synthèse audio « Écouter la fiche », navigation au clavier | toute fiche produit |
| 4. IA contextuelle (bonus) | Tri et synthèse des avis selon le niveau et l'usage du lecteur, questions sur la fiche ; Gemini appelé au clic, repli par règles | toute fiche produit |

## Toyota : « Développez façon TPS »

| Exigence | Réponse | Où |
|---|---|---|
| Qualité SonarCloud, Quality Gate vert | Workflow TPS Challenge à chaque push sur `main` ; 0 bug, 0 vulnérabilité, 0 code smell | [docs/TOYOTA.md](TOYOTA.md) |
| Couverture de tests | Vitest et couverture v8, 457 tests, 80 % des lignes | `npm run test:coverage` |
| Commits réguliers et lisibles | Préfixes `feat:`, `fix:`, `test:`, `refactor:`, `docs:`, petites PR, hook pre-push `npm run check` | historique Git |
