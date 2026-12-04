# Scénario de démo : 5 minutes pour les jurys

Fil conducteur : **un surfeur réel, une session réelle**, puis ce que ses données deviennent pour Surfrider. On raconte une histoire, puis on montre chaque défi en 20 à 30 secondes.

> Ce scénario décrit la démo visée. Avant chaque passage, vérifier ce qui est réellement sur la version déployée et sauter toute étape dont la fonctionnalité n'est pas livrée. Plusieurs écrans sont encore **en cours** ou **prévus** au moment où ce document est écrit (voir l'état par brique dans [ARCHITECTURE.md](ARCHITECTURE.md)).

## À préparer avant le passage

### La veille (ou une heure avant)

- [ ] URL de production qui répond, notée dans le [README](../README.md) ([vérifications](DEPLOIEMENT.md#3-vérifications-après-déploiement)).
- [ ] `DATABASE_URL` branchée pour que la fiche saisie pendant la démo soit encore là sur le dashboard (sinon le store mémoire peut la perdre entre deux requêtes).
- [ ] `GEMINI_API_KEY` en production, et un repli sans IA testé.
- [ ] Un déploiement sain repéré pour un [rollback](DEPLOIEMENT.md#4-rollback) express.
- [ ] Client MCP (Claude Desktop ou autre) configuré avec l'URL de production et `MCP_API_KEY`, conversation vierge ouverte.
- [ ] Onglets ouverts dans cet ordre : accueil, page spot de démo, dashboard, collection, équipement, SonarCloud du projet, leaderboard Toyota, onglet Actions du repo.
- [ ] Téléphone prêt à afficher l'appli (le public cible est mobile) ou affichage en vue mobile dans le navigateur.
- [ ] Son coupé ou réglé (sons du casino).
- [ ] Captures d'écran de secours de chaque écran, en cas de réseau défaillant.

### Données de démo

- Spot de démo conseillé : **Côte des Basques, Biarritz** (`/spots/biarritz-cote-des-basques`), amorcé par les sessions de démo.
- Fiche à saisir, préparée à l'avance : surf, 07:30 → 09:00, une dizaine de pratiquants, crème solaire, quelques déchets plastiques, symptôme « irritation ».
- Une anomalie à simuler sur le score de qualité de l'eau (doublon de fiche, par exemple).

### Répartition des rôles

| Qui | Fait quoi |
|---|---|
| Narrateur | raconte l'histoire et tient le chronomètre |
| Pilote | manipule l'appli, ne parle pas |
| Propriétaires de défi | prennent la parole 20 secondes sur leur défi si le jury pose une question |

## Déroulé (5 minutes)

| Temps | Séquence | Écran | Message clé |
|---|---|---|---|
| 0:00 – 0:30 | **Le problème** | accueil | Un tiers des surfeurs ont déjà eu une otite, une gastro ou une irritation. La qualité de l'eau n'est surveillée qu'en été. Surfrider a besoin de données toute l'année, que seuls les surfeurs peuvent fournir. |
| 0:30 – 1:15 | **Avant la session** | accueil puis page spot | Le bulletin se lit d'un coup d'œil : une ligne par spot, des cases colorées pour la houle, le vent et la qualité de l'eau. On ouvre le meilleur spot : conditions, marée, webcam, au même endroit. La raison d'ouvrir l'appli à chaque session. |
| 1:15 – 2:00 | **La fiche de session en 30 secondes** | Fiche de session | On remplit la fiche, chronomètre visible ; le résumé à droite se complète à chaque réponse. Elle remplace la fiche papier et rapporte des jetons. |
| 2:00 – 2:30 | **Ce que voit Surfrider** | dashboard | La fiche apparaît dans les données du spot. Export CSV ou JSON en un clic, pour l'expertise et le plaidoyer européen. |
| 2:30 – 4:45 | **Un passage par défi** | voir ci-dessous | Chaque défi est une fonctionnalité de l'appli, pas un projet à part. |
| 4:45 – 5:00 | **Conclusion** | accueil | Un suivi après la session comme pour le running, au service d'une surveillance des eaux toute l'année. |

### Passage par défi (2 min 15)

| Durée | Défi | Ce qu'on montre |
|---|---|---|
| 25 s | **BGH Data Detective** | Sur la page spot, « Vérifier ce chiffre » : sessions utilisées, règle de calcul, date. On simule une anomalie (doublon), le score réagit, on consigne la décision. |
| 25 s | **CGI casino** | Les cotes du spot et le commentaire du croupier IA, les jetons gagnés par la fiche, un paquet ouvert dans la collection : la carte se retourne, s'incline en 3D sous la souris et révèle son fait sourcé. |
| 25 s | **Cyberg MCP** | Dans le client MCP : « J'ai surfé ce matin à la Côte des Basques de 7 h 30 à 9 h, j'ai vu des mégots. » L'assistant demande confirmation, la fiche est validée puis apparaît dans l'appli avec la source `mcp`. |
| 20 s | **Decathlon caméléon** | Deux fiches produit à la suite : l'interface, le ton et les indicateurs changent selon l'article. |
| 20 s | **Salvia GreenSkill** | La skill appliquée à notre code : un anti-pattern détecté, la correction, la mesure avant/après. Cache Open-Meteo de 30 minutes. |
| 20 s | **Toyota TPS** | SonarCloud (Quality Gate, couverture), la courbe du leaderboard, l'historique de commits régulier, la CI et le hook pre-push. Détails dans [TOYOTA.md](TOYOTA.md). |

## Plans de secours

| Problème | Réaction |
|---|---|
| Gemini ne répond pas | continuer : l'appli affiche son repli sans IA, et c'est un argument (« l'appli ne dépend pas de l'IA »). |
| Open-Meteo ne répond pas | les conditions de démo s'affichent avec l'origine `mock` : le dire. |
| La fiche saisie n'apparaît pas au dashboard | montrer une fiche existante des données de démo, ne pas chercher à corriger en direct. |
| Production cassée | Instant Rollback sur Vercel, ou captures de secours. |
| Client MCP en panne | montrer une capture de la conversation préparée. |
| Le temps file | couper Decathlon et GreenSkill à 10 secondes chacun, jamais la conclusion. |

## Questions probables du jury

- **Pourquoi les surfeurs l'utiliseraient-ils à chaque session ?** Parce que l'avant-session regroupe ce qu'ils consultent déjà sur plusieurs sites, et que le débrief prend 30 secondes et rapporte des jetons.
- **Que fait Surfrider des données ?** Il les exporte en CSV ou JSON, par spot et par période, avec la provenance de chaque chiffre.
- **Et sans IA ?** Chaque appel Gemini a un repli : l'appli reste utilisable sans clé.
- **Et les données personnelles ?** Seul le nom du waterman est demandé, comme sur la fiche papier Surfrider. Aucun secret n'est dans le code.
