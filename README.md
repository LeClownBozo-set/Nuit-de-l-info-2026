# Nuit Du Goon 2026

Zbi

## Défis

### Défi 1 : « IA qu'à demander » (Cyberg, 600 €)

Un serveur MCP (Model Context Protocol) permet à un assistant IA (Claude, Cursor, etc.) d'interagir directement avec l'application Surfrider : interroger un spot et enregistrer une session de surf en langage naturel.

Code : [`surfrider-mcp/`](surfrider-mcp/), détails dans [`surfrider-mcp/README.md`](surfrider-mcp/README.md).

**Outils exposés**

- `get_spot_conditions(spot)` : houle, marée, vent et signalements de pollution.
- `log_surf_session(...)` : enregistre une session à partir d'un débrief structuré par l'assistant.
- `export_surfrider_report(zone)` : synthèse statistique d'une zone.

**Lancer et tester**

```bash
cd surfrider-mcp
python3 server.py                  # serveur stdio
python3 -m unittest -v test_server  # tests
```

**Limites** : spots et conditions fictifs, sessions en mémoire uniquement.
