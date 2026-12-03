# Surfrider MCP : « IA qu'à demander » (défi Cyberg)

Serveur MCP branché sur le site Surfrider ([`../surfrider-site`](../surfrider-site)). Il n'a pas de données propres : chaque outil appelle l'API du site. Une session confirmée par la personne apparaît donc sur le site.

## Outils

| Outil | Type | Rôle |
|---|---|---|
| `list_spots()` | lecture | Liste les spots (nom, zone) |
| `get_spot_conditions(spot)` | lecture | Houle, vent et direction (Open-Meteo). La marée n'est pas fournie par cette source |
| `preview_surf_session(...)` | prévisualisation | Prépare une session, renvoie un résumé et un code. N'écrit rien |
| `confirm_surf_session(code)` | **écriture** | Enregistre la session prévisualisée. Code valable 5 minutes, usage unique |
| `export_surfrider_report(zone)` | lecture | Synthèse statistique d'une zone |

L'enregistrement se fait en deux temps : l'assistant prépare, montre le résumé à la personne, et ne confirme qu'après son accord explicite. Le nom du spot peut être partiel (« Hossegor » trouve « Hossegor-La Graviere »).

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
cd surfrider-site && python3 -m unittest -v test_app      # 11 tests
cd surfrider-mcp && python3 -m unittest -v test_server    # 17 tests, dont le transport HTTP
```

## Sécurité

- **Écriture en deux temps** : aucune session n'est enregistrée sans le code renvoyé par la prévisualisation. Le site refuse un code expiré ou déjà utilisé.
- **Entrées contraintes** : produits limités à une liste fermée, bornes numériques, taille du corps limitée. Une phrase libre glissée dans un champ est refusée au lieu d'être stockée.
- **Authentification** : jeton pour écrire sur le site, jeton distinct pour le transport HTTP du MCP, comparaison à temps constant.

## Limites

- **Confirmation** : elle repose sur l'assistant qui attend l'accord de la personne. Un assistant qui enchaîne les deux appels sans demander contourne cette garde. Une vraie confirmation hors bande demanderait le mécanisme d'élicitation de MCP ou une validation sur le site.
- **Injection de prompt** : les valeurs sont contrôlées, mais le texte renvoyé par les outils reste lu par l'assistant. Le résumé de la prévisualisation n'est donc pas une garantie.
- **Données** : sessions en mémoire, perdues au redémarrage du site. Conditions réelles pour la houle et le vent uniquement, pas pour la marée.
- **Transport HTTP** : pas de TLS, à mettre derrière un reverse proxy pour une exposition publique.
