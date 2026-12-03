# Surfrider MCP : « IA qu'à demander » (défi Cyberg)

Serveur MCP branché sur le site Surfrider ([`../surfrider-site`](../surfrider-site)). Il n'a pas de données propres : chaque outil appelle l'API du site. Une session n'est enregistrée que si la personne la confirme elle-même sur la page du site.

## Outils

| Outil | Type | Rôle |
|---|---|---|
| `list_spots()` | lecture | Liste les spots (nom, zone) |
| `get_spot_conditions(spot)` | lecture | Houle, vent et direction (Open-Meteo). Marée : non disponible |
| `preview_surf_session(...)` | préparation | Renvoie un résumé et un lien de confirmation. N'enregistre rien |
| `export_surfrider_report(zone)` | lecture | Synthèse statistique d'une zone |

Il n'existe **pas** d'outil de confirmation côté assistant. Seule la personne peut enregistrer une session, en cliquant sur « Confirmer » dans la page ouverte par le lien.

Le nom du spot peut être partiel (« Hossegor » trouve « Hossegor-La Graviere »).

## Parcours

1. La personne dit : *« Je suis sorti 1h30 à Hossegor, 12 pratiquants, 3 déchets, crème solaire. »*
2. L'assistant appelle `preview_surf_session` et affiche le résumé et le lien `…/confirmer/<id>`.
3. La personne ouvre le lien, vérifie le résumé et clique sur « Confirmer ».
4. La session apparaît sur la page d'accueil et dans les rapports de zone.

Le lien expire au bout de 15 minutes. Une confirmation ne peut servir qu'une fois.

## Jeton

Le site et le serveur MCP partagent un jeton, à générer une fois :

```bash
export SURFRIDER_API_TOKEN=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
```

Il n'y a pas de valeur par défaut : le site refuse de démarrer sans lui. Ne le mets dans aucun fichier versionné.

## Lancer le site

```bash
cd surfrider-site
PORT=8000 python3 app.py     # http://127.0.0.1:8000
```

Les sessions sont enregistrées dans `surfrider-site/data.json`, ou dans le fichier indiqué par `SURFRIDER_DATA`. Ce fichier est écrit de façon atomique et survit aux redémarrages. Il ne doit pas être versionné.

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
cd surfrider-site && python3 -m unittest -v test_app      # 17 tests
cd surfrider-mcp && python3 -m unittest -v test_server    # 16 tests, dont le transport HTTP
```

Les tests utilisent un fichier de données temporaire, jamais le vrai.

## Sécurité

- **La personne confirme, pas l'assistant** : l'assistant n'a aucun outil pour enregistrer. Le site n'accepte la confirmation que depuis sa propre origine.
- **Entrées contraintes** : produits limités à une liste fermée, bornes numériques, taille du corps limitée. Une phrase libre glissée dans un champ est refusée.
- **Authentification** : jeton pour préparer sur le site, jeton distinct pour le transport HTTP du MCP. Comparaison à temps constant.
- **Identifiants de confirmation** : aléatoires, à usage unique, expirant au bout de 15 minutes.

## Limites

- **Lien de confirmation** : celui qui peut lire la réponse de l'outil peut aussi ouvrir le lien. Le garde-fou repose donc sur la personne qui vérifie le résumé avant de cliquer. Un vrai contrôle hors bande (identité de la personne, double validation) demanderait un compte utilisateur.
- **Injection de prompt** : les valeurs sont contrôlées, mais le texte renvoyé par les outils reste lu par l'assistant.
- **Marée** : aucune source gratuite sans clé trouvée. NOAA (sans clé) ne couvre que les États-Unis. Une clé de service de marée donnerait la marée française.
- **Données** : conditions réelles pour la houle et le vent. Sessions dans un fichier JSON, pas dans une base.
- **Transport HTTP** : pas de TLS. À mettre derrière un reverse proxy pour une exposition publique.
