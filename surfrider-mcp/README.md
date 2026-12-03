# Surfrider MCP : « IA qu'à demander » (défi Cyberg)

Serveur MCP branché sur le site Surfrider ([`../surfrider-site`](../surfrider-site)). Il n'a pas de données propres : chaque outil appelle l'API du site. Une session n'est enregistrée que si une personne connectée à son compte la confirme sur le site.

## Outils

| Outil | Type | Rôle |
|---|---|---|
| `list_spots()` | lecture | Liste les spots (nom, zone) |
| `get_spot_conditions(spot)` | lecture | Houle, vent et direction (Open-Meteo), prochaines marées (WorldTides) |
| `preview_surf_session(...)` | préparation | Renvoie un résumé et un lien de confirmation. N'enregistre rien |
| `export_surfrider_report(zone)` | lecture | Synthèse statistique d'une zone |

Il n'existe **aucun outil de confirmation** côté assistant. Le jeton MCP ne permet ni de confirmer, ni de lire, ni d'annuler une session en attente.

Le nom du spot peut être partiel (« Hossegor » trouve « Hossegor-La Graviere »).

## Parcours

1. La personne dit : *« Je suis sorti 1h30 à Hossegor, 12 pratiquants, 3 déchets, crème solaire. »*
2. L'assistant appelle `preview_surf_session` et affiche le résumé et le lien `…/confirmer/<id>`.
3. La personne ouvre le lien, se connecte à son compte si besoin, vérifie le résumé, puis clique sur **Confirmer** ou **Annuler la session**.
4. La session apparaît sur la page d'accueil, qui se rafraîchit toute seule, et dans les rapports de zone.

Le lien expire au bout de 15 minutes. Une confirmation ne peut servir qu'une fois.

## Jetons et comptes

Deux secrets distincts, à ne pas confondre :

- **`SURFRIDER_API_TOKEN`** : partagé entre le site et le serveur MCP, sert uniquement à **préparer** une session. Il ne donne accès à aucune confirmation.
- **Compte utilisateur** : seul moyen de **confirmer ou annuler**. Créé sur le site, avec un mot de passe d'au moins 12 caractères.

Génère le jeton une fois :

```bash
export SURFRIDER_API_TOKEN=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
```

Il n'y a pas de valeur par défaut : le site refuse de démarrer sans lui. Ne le mets dans aucun fichier versionné.

## Lancer le site

```bash
cd surfrider-site
PORT=8000 python3 app.py                       # http://127.0.0.1:8000
```

Créer un compte (une fois, le mot de passe est saisi sans être affiché) :

```bash
cd surfrider-site
python3 app.py --creer-utilisateur mon_nom
```

Les sessions et les comptes sont enregistrés dans `surfrider-site/data.json`, ou dans le fichier indiqué par `SURFRIDER_DATA`. Ce fichier est écrit de façon atomique et survit aux redémarrages. Il contient les hachages des mots de passe, il ne doit pas être versionné (déjà ignoré par `.gitignore`).

Derrière un reverse proxy en HTTPS, définir `SURFRIDER_HTTPS=1` pour que le cookie de connexion soit `Secure`.

## Brancher un client

### Transport stdio (local)

```bash
claude mcp add surfrider \
  -e SURFRIDER_SITE_URL=http://127.0.0.1:8000 \
  -e SURFRIDER_API_TOKEN="$SURFRIDER_API_TOKEN" \
  -- python3 /chemin/absolu/vers/surfrider-mcp/server.py
```

Claude Desktop, dans `claude_desktop_config.json` :

```json
{
  "mcpServers": {
    "surfrider": {
      "command": "python3",
      "args": ["/chemin/absolu/vers/surfrider-mcp/server.py"],
      "env": {"SURFRIDER_SITE_URL": "http://127.0.0.1:8000", "SURFRIDER_API_TOKEN": "<ton jeton>"}
    }
  }
}
```

### Transport HTTP

Le serveur écoute sur `POST /mcp`. Il exige un jeton MCP distinct, `MCP_HTTP_TOKEN`, et refuse les origines étrangères.

```bash
export MCP_HTTP_TOKEN=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
SURFRIDER_SITE_URL=http://127.0.0.1:8000 SURFRIDER_API_TOKEN="$SURFRIDER_API_TOKEN" \
  python3 server.py --http 8010
```

Client Claude Code :

```json
{
  "mcpServers": {
    "surfrider": {
      "type": "http",
      "url": "http://127.0.0.1:8010/mcp",
      "headers": {"Authorization": "Bearer <MCP_HTTP_TOKEN>"}
    }
  }
}
```

## Tests

```bash
cd surfrider-site && python3 -m unittest -v test_app      # 32 tests
cd surfrider-mcp && python3 -m unittest -v test_server    # 16 tests, dont le transport HTTP
```

Les tests utilisent un fichier de données temporaire, jamais le vrai.

## Sécurité

- **Seule une personne confirme** : confirmer et annuler exigent un compte connecté. Le jeton de l'assistant est refusé, même avec le lien (testé).
- **Cookie de session** : `HttpOnly`, `SameSite=Strict`, expire après 8 heures, `Secure` derrière HTTPS.
- **Mots de passe** : hachés en PBKDF2-SHA256 (200 000 itérations) avec un sel aléatoire. Jamais stockés en clair.
- **Origine vérifiée** : confirmation et annulation refusées depuis une autre origine, même connecté.
- **Entrées contraintes** : produits limités à une liste fermée, bornes numériques, taille de requête limitée.
- **Jeton MCP HTTP** distinct du jeton du site, comparaison à temps constant.

## Limites

- **Pas de limitation des tentatives de connexion** : un mot de passe faible peut être deviné. À ajouter avant une mise en ligne.
- **Sessions de connexion en mémoire** : une connexion est perdue au redémarrage du site (il faut se reconnecter).
- **Un seul rôle** : tout compte peut confirmer n'importe quelle session.
- **Injection de prompt** : les valeurs sont contrôlées, mais le texte renvoyé par les outils reste lu par l'assistant.
- **Marées** : WorldTides, avec la clé `SURFRIDER_TIDE_API_KEY` (dans `.env`). Sans clé, la marée est marquée indisponible.
- **Données** : conditions réelles pour la houle et le vent. Sessions et comptes dans un fichier JSON, pas dans une base.
- **Transport HTTP** : pas de TLS dans le serveur, à mettre derrière un reverse proxy pour une exposition publique.
