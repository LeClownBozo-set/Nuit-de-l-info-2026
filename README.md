## Défis

### Défi 1 : « IA qu'à demander » (Cyberg, 600 €)

Un serveur MCP (Model Context Protocol) branché sur le site Surfrider permet à un assistant IA (Claude, Cursor, etc.) de consulter les spots et de préparer une session de surf en langage naturel. **La personne confirme elle-même**, connectée à son compte, sur une page du site : l'assistant ne peut pas enregistrer seul.

- Site : [`surfrider-site/`](surfrider-site/) (page d'accueil avec conditions en direct et rapport par zone, connexion, page de confirmation, API JSON, persistance dans un fichier JSON)
- Serveur MCP : [`surfrider-mcp/`](surfrider-mcp/), détails et branchement client dans [`surfrider-mcp/README.md`](surfrider-mcp/README.md)
- Démo et pitch : [`docs/demo-et-pitch.md`](docs/demo-et-pitch.md)

**Outils exposés**

- `list_spots()` : liste les spots.
- `get_spot_conditions(spot)` : houle et vent réels (Open-Meteo), prochaines marées (WorldTides, si la clé est définie).
- `preview_surf_session(...)` : renvoie un résumé et un lien de confirmation, sans rien enregistrer.
- `export_surfrider_report(zone)` : synthèse statistique d'une zone.

**Lancer et tester**

```bash
export SURFRIDER_API_TOKEN=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
cd surfrider-site && python3 app.py --creer-utilisateur mon_nom   # une fois, pour confirmer
cd surfrider-site && python3 app.py                               # site sur http://127.0.0.1:8000
cd surfrider-site && python3 -m unittest -v test_app              # 32 tests
cd surfrider-mcp && python3 -m unittest -v test_server            # 16 tests
```

Le serveur MCP se lance en stdio (`python3 server.py`) ou en HTTP (`python3 server.py --http 8010`). Branchement client dans [`surfrider-mcp/README.md`](surfrider-mcp/README.md).

**Clé marée** : `SURFRIDER_TIDE_API_KEY` dans `.env` (WorldTides). Sans elle, la carte affiche « marées indisponibles ». Voir [`.env.example`](.env.example).

**Limites** : pas de limitation des tentatives de connexion, un seul rôle, pas de TLS, pas de déploiement public.
