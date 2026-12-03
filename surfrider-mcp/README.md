# Surfrider MCP : « IA qu'à demander » (défi Cyberg)

Serveur MCP (stdio, sans dépendance) qui permet à un assistant IA d'interroger les spots et d'enregistrer une session de surf en langage naturel.

## Outils exposés

| Outil | Rôle |
|---|---|
| `get_spot_conditions(spot)` | Houle, marée, vent et signalements de pollution d'un spot |
| `log_surf_session(...)` | Enregistre une session (durée, baigneurs, pratiquants, bateaux, déchets, produits utilisés) |
| `export_surfrider_report(zone)` | Synthèse statistique d'une zone pour l'association |

L'assistant convertit le débrief oral en arguments structurés, puis appelle `log_surf_session`.

## Lancer le serveur

```bash
python3 server.py
```

Exemple de connexion (Claude Desktop, `claude_desktop_config.json`) :

```json
{
  "mcpServers": {
    "surfrider": {
      "command": "python3",
      "args": ["/chemin/absolu/vers/surfrider-mcp/server.py"]
    }
  }
}
```

## Tests

```bash
python3 -m unittest -v test_server
```

## Limites connues

- Données de spots fictives et conditions simulées : à remplacer par une API houle/marée réelle.
- Sessions stockées en mémoire, perdues à l'arrêt du serveur.
