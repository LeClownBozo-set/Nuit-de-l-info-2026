# Démo et pitch : Surfrider, « IA qu'à demander »

## Scénario de démo (2 minutes)

Préparation (avant la présentation) :
- Créer un compte une fois : `cd surfrider-site && python3 app.py --creer-utilisateur mon_nom`
- Lancer le site : `cd surfrider-site && PORT=8000 python3 app.py`
- Connecter Claude Code au serveur MCP (voir `surfrider-mcp/README.md`).
- Ouvrir la page d'accueil du site dans le navigateur, à côté du terminal.

Déroulé :

1. **La phrase** (on parle à l'assistant) : *« Je suis sorti 1h30 à Hossegor, on était 12 pratiquants, j'ai vu 3 déchets, j'avais de la crème solaire et du déodorant. »*
2. **Les conditions** (optionnel, pour l'effet waouh) : *« Quelle houle à Biarritz ? »* L'assistant appelle `get_spot_conditions` sur des données réelles, et la page d'accueil affiche les mêmes valeurs.
3. **Le résumé** : l'assistant appelle `preview_surf_session` et affiche le résumé et le lien. Rien n'est encore enregistré : on le montre sur la page d'accueil, la session n'y est pas.
4. **La confirmation** : on ouvre le lien, on se connecte à son compte, on vérifie le résumé, on clique sur « Confirmer ».
5. **Le résultat** : la page d'accueil se met à jour toute seule. La session apparaît dans le tableau. Demander à l'assistant *« Fais-moi le rapport des Landes »* : `export_surfrider_report` renvoie les totaux, et la page affiche le même rapport.

Point clé à dire pendant l'étape 3 : *« L'assistant ne peut pas enregistrer lui-même. Il n'a pas de compte, seule la personne connectée valide, sur la page. »*

Plan B si le réseau tombe : les conditions réelles deviennent indisponibles (la carte affiche un message clair), mais l'enregistrement fonctionne en local.

## Pitch (1 minute)

- **Problème** : les surfeurs sont exposés toute l'année aux pollutions, alors que la surveillance officielle est estivale. La fiche papier après session décourage la saisie.
- **Solution** : on dit à un assistant ce qu'on a vécu dans l'eau, il remplit la fiche, la personne confirme, et l'association récupère des données agrégées par zone.
- **Ce qui est nouveau** : un vrai serveur MCP branché sur un vrai site (API HTTP, page de confirmation, persistance), pas une démo isolée.
- **Ce qui est sûr** : l'assistant ne peut qu'enregistrer une préparation. La personne confirme sur la page, et le site contrôle chaque entrée.

## Points sécurité (à citer, pas seulement à montrer)

1. **Pas de confirmation par l'assistant** : aucun outil ne valide une session, et le jeton de l'assistant est refusé sur la confirmation et l'annulation, même avec le lien. Démontrable : la liste des outils ne contient que quatre fonctions, et `curl` avec le seul jeton renvoie « connexion requise ».
2. **Entrées contraintes** : produits limités à une liste fermée, bornes numériques, taille de requête limitée. Une phrase libre dans un champ est refusée.
3. **Jetons séparés** : un jeton pour préparer sur le site, un autre pour le transport HTTP du MCP. Aucune valeur par défaut, le site refuse de démarrer sans jeton.
4. **Liens à usage unique et expirables** : 15 minutes, un seul usage.
5. **Origine vérifiée** à la confirmation : une page étrangère ne peut pas valider une session à la place de la personne.
6. **Écritures atomiques** : le fichier de données n'est jamais à moitié écrit.

## Limites à assumer en démo

- Le lien de confirmation est lisible par qui voit la réponse de l'assistant, mais il ne sert à rien sans compte connecté.
- Pas de limitation des tentatives de connexion, un seul rôle, les connexions sont perdues au redémarrage.
- Marées : WorldTides, avec une clé. Le quota du fournisseur est limité : pendant la démo, les conditions sont mises en cache 10 minutes pour économiser les appels.
- Pas de TLS et pas de déploiement public. Le serveur tourne en local.
- Sessions dans un fichier JSON, pas dans une base.

## Questions probables du jury

- *« Et si l'assistant se trompe dans le résumé ? »* : la personne voit le résumé avant de confirmer. Rien ne part sans son clic.
- *« Pourquoi pas une confirmation dans l'assistant ? »* : parce que l'assistant lit du texte qui peut être piégé. Un clic sur une page séparée est plus difficile à détourner.
- *« C'est en ligne ? »* : non, pas encore. Il faut un reverse proxy avec TLS et un vrai jeton.
