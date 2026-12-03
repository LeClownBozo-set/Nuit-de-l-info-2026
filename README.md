# Nuit Du Goon 2026

Zbi

## Défis

### Défi 1 : « IA qu'à demander » (Cyberg, 600 €)

Un serveur MCP (Model Context Protocol) branché sur le site Surfrider permet à un assistant IA (Claude, Cursor, etc.) d'interroger un spot et d'enregistrer une session de surf en langage naturel. La session apparaît ensuite sur le site.

- Site : [`surfrider-site/`](surfrider-site/) (page publique + API JSON)
- Serveur MCP : [`surfrider-mcp/`](surfrider-mcp/), détails et branchement client dans [`surfrider-mcp/README.md`](surfrider-mcp/README.md)

**Outils exposés**

- `list_spots()` : liste les spots.
- `get_spot_conditions(spot)` : houle et vent réels (Open-Meteo), pas de marée.
- `preview_surf_session(...)` : prépare une session et renvoie un résumé et un code.
- `confirm_surf_session(code)` : enregistre la session, après accord de la personne.
- `export_surfrider_report(zone)` : synthèse statistique d'une zone.

**Lancer et tester**

```bash
export SURFRIDER_API_TOKEN=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
cd surfrider-site && python3 app.py                      # site sur http://127.0.0.1:8000
cd surfrider-site && python3 -m unittest -v test_app     # 11 tests
cd surfrider-mcp && python3 -m unittest -v test_server   # 17 tests
```

Le serveur MCP se lance en stdio (`python3 server.py`) ou en HTTP (`python3 server.py --http 8010`). Branchement client dans [`surfrider-mcp/README.md`](surfrider-mcp/README.md).

**Limites** : sessions en mémoire, marée non disponible, confirmation reposant sur l'assistant, pas de TLS.
