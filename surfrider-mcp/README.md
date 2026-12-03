# Surfrider MCP : « IA qu'à demander » (défi Cyberg)

Serveur MCP (stdio, sans dépendance) branché sur le site Surfrider ([`../surfrider-site`](../surfrider-site)). Il n'a pas de données propres : chaque outil appelle l'API HTTP du site. Une session enregistrée par l'assistant apparaît donc sur le site.

## Outils exposés

| Outil | Action | Rôle |
|---|---|---|
| `list_spots()` | lecture | Liste les spots connus (nom, zone) |
| `get_spot_conditions(spot)` | lecture | Houle, marée, vent et signalements d'un spot |
| `log_surf_session(...)` | **écriture** | Enregistre une session (spot, durée, pratiquants, déchets, produits…) |
| `export_surfrider_report(zone)` | lecture | Synthèse statistique d'une zone |

Le nom du spot peut être partiel (« Hossegor » trouve « Hossegor-La Graviere »). En cas de doute, l'assistant appelle `list_spots` d'abord.

## Mise en place

1. Lancer le site (dans un terminal) :
   ```bash
   cd surfrider-site
   SURFRIDER_API_TOKEN=mon-secret python3 app.py   # http://127.0.0.1:8000
   ```
2. Brancher le serveur MCP à Claude Code (dans le dossier du dépôt) :
   ```bash
   claude mcp add surfrider \
     -e SURFRIDER_SITE_URL=http://127.0.0.1:8000 \
     -e SURFRIDER_API_TOKEN=mon-secret \
     -- python3 /chemin/absolu/vers/surfrider-mcp/server.py
   ```
3. Demander en langage naturel : *« Je suis sorti 1h30 à Hossegor avec 12 pratiquants, 3 déchets, crème solaire. Enregistre ma session. »*

Pour Claude Desktop, ajouter dans `claude_desktop_config.json` :

```json
{
  "mcpServers": {
    "surfrider": {
      "command": "python3",
      "args": ["/chemin/absolu/vers/surfrider-mcp/server.py"],
      "env": {"SURFRIDER_SITE_URL": "http://127.0.0.1:8000", "SURFRIDER_API_TOKEN": "mon-secret"}
    }
  }
}
```

Le site affiche les sessions sur sa page d'accueil.

## Tests

```bash
python3 -m unittest -v test_server          # ici, depuis surfrider-mcp/ (démarre le site en interne)
cd ../surfrider-site && python3 -m unittest -v test_app
```

## Sécurité et limites

- **Authentification** : les écritures exigent un jeton (`SURFRIDER_API_TOKEN`). Le défaut `demo-token` ne doit pas servir en production.
- **Pas de confirmation** avant `log_surf_session` : l'assistant écrit directement.
- **Données** : spots fictifs, conditions simulées, sessions en mémoire (perdues à l'arrêt du site).
- **Transport** : stdio uniquement, pas encore de serveur HTTP distant.
