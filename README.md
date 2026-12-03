# Nuit Du Goon 2026

Zbi

## Défis

### Défi 1 : « IA qu'à demander » (Cyberg, 600 €)

Un serveur MCP (Model Context Protocol) branché sur le site Surfrider permet à un assistant IA (Claude, Cursor, etc.) d'interroger un spot et d'enregistrer une session de surf en langage naturel. La session apparaît ensuite sur le site.

- Site : [`surfrider-site/`](surfrider-site/) (page publique + API JSON)
- Serveur MCP : [`surfrider-mcp/`](surfrider-mcp/), détails et branchement client dans [`surfrider-mcp/README.md`](surfrider-mcp/README.md)

**Outils exposés**

- `list_spots()` : liste les spots.
- `get_spot_conditions(spot)` : houle, marée, vent et signalements de pollution.
- `log_surf_session(...)` : enregistre une session (action d'écriture).
- `export_surfrider_report(zone)` : synthèse statistique d'une zone.

**Lancer et tester**

```bash
cd surfrider-site && SURFRIDER_API_TOKEN=mon-secret python3 app.py   # site sur http://127.0.0.1:8000
cd surfrider-site && python3 -m unittest -v test_app
cd surfrider-mcp && python3 -m unittest -v test_server
```

**Limites** : spots et conditions fictifs, sessions en mémoire, pas de confirmation avant écriture, transport stdio uniquement.
