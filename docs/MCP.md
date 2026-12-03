# Serveur MCP Line-up (défi Cyberg « IA qu'à demander »)

Le serveur MCP de **Line-up** expose en **Streamable HTTP** sur `/api/mcp` les données et actions du site (couche unique `src/lib/data/`, validation partagée `sessionInputSchema`).

- **Endpoint production :** `https://nuit-du-goon-2026.vercel.app/api/mcp`
- **Endpoint local :** `http://localhost:3000/api/mcp`
- **Santé MCP :** `GET /api/health` indique `"mcpAuth": "configured"` lorsque `MCP_API_KEY` est définie.

## Outils exposés (5 tools)

| Outil | Accès | Rôle |
|---|---|---|
| `list_spots` | Public (lecture) | Liste les 8 spots avec ville, nombre de fiches et score de qualité d'eau |
| `get_spot_conditions` | Public (lecture) | Houle, période, vent, marée, température, score « ça rentre ? », qualité d'eau et signalements récents (nom approximatif accepté, ex. `la gravière`) |
| `where_should_i_surf` | Public (lecture) | Croise conditions, niveau (`debutant`, `intermediaire`, `confirme`), qualité d'eau et alertes sanitaires pour conseiller où aller et quel spot éviter |
| `export_surfrider_report` | Public (lecture) | Synthèse statistique Surfrider (heures d'exposition, part hors saison, symptômes, produits, déchets) par zone, spot ou période |
| `log_surf_session` | Protégé (`Bearer MCP_API_KEY`) | Enregistre un débrief post-session (`source: "mcp"`) validé par `sessionInputSchema`, **en deux temps** avec confirmation obligatoire |

## Sécurité et fiabilité

1. **Authentification à deux niveaux** : les 4 outils de lecture sont publics ; l'écriture (`log_surf_session`) exige un en-tête `Authorization: Bearer <MCP_API_KEY>` vérifié à temps constant (`crypto.timingSafeEqual`). Un mauvais jeton renvoie HTTP `401`.
2. **Confirmation humaine en deux temps** :
   - Appel 1 (sans `confirm=true` / `confirmToken`) : valide les entrées via `parseSessionInput` (`src/lib/validation/session.ts`), ne sauvegarde rien et renvoie un récapitulatif ainsi qu'un `confirmToken` signé HMAC-SHA256 (expirant au bout de 15 minutes et lié au hash canonique du payload).
   - Appel 2 (avec `confirm: true` et `confirmToken`) : vérifie la signature, la non-expiration, l'intégrité du payload (impossible de modifier le spot ou les valeurs entre aperçu et confirmation) et l'usage unique, puis écrit via `createSession(..., 'mcp')`.
3. **Validation partagée** : toutes les règles métier (`PRACTICES`, `PRODUCTS`, `WASTE_TYPES`, `SYMPTOMS`, bornes numériques, cohérence `startTime` / `endTime` / `durationMin`) viennent du même schéma Zod que le formulaire web et `/api/sessions`.
4. **Protection contre l'injection de prompt** : les champs texte libres (`notes`, noms de watermen) sont nettoyés (suppression des caractères de contrôle et balises/délimiteurs `<`, `>`, `` ` ``, troncature) et marqués comme données utilisateur non fiables dans les réponses et descriptions des outils.
5. **Limitation de débit** : protection en mémoire par client (`60` requêtes / minute, réponse HTTP `429` avec `Retry-After`).

## Brancher un client MCP

> Pour la lecture seule (`list_spots`, `get_spot_conditions`, `where_should_i_surf`, `export_surfrider_report`), l'en-tête `Authorization` est facultatif. Pour enregistrer une fiche (`log_surf_session`), ajouter `Authorization: Bearer <MCP_API_KEY>`.

### Claude Code

```bash
claude mcp add --transport http line-up https://nuit-du-goon-2026.vercel.app/api/mcp \
  --header "Authorization: Bearer <MCP_API_KEY>"
```

Version lecture seule (sans clé) :

```bash
claude mcp add --transport http line-up https://nuit-du-goon-2026.vercel.app/api/mcp
```

### Claude Desktop

Dans `claude_desktop_config.json` (via `mcp-remote`, pris en charge sur toute version de Claude Desktop) :

```json
{
  "mcpServers": {
    "line-up": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://nuit-du-goon-2026.vercel.app/api/mcp",
        "--header",
        "Authorization: Bearer ${MCP_API_KEY}"
      ],
      "env": {
        "MCP_API_KEY": "<MCP_API_KEY>"
      }
    }
  }
}
```

### Gemini CLI

Dans `~/.gemini/settings.json` :

```json
{
  "mcpServers": {
    "line-up": {
      "httpUrl": "https://nuit-du-goon-2026.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer <MCP_API_KEY>"
      }
    }
  }
}
```

## Scénario de démo (25 secondes)

1. **Question conseil** : *« Où surfer aujourd'hui près de Biarritz pour un niveau intermédiaire ? »* → `where_should_i_surf` croise houle, vent, qualité d'eau et signalements récents.
2. **Débrief dicté** : *« Je sors de l'eau à Hossegor, 1 h 30, une vingtaine de baigneurs, 2 bateaux de pêche, j'avais de la crème solaire, j'ai vu 3 bouteilles plastique »* → l'assistant appelle `log_surf_session` sans `confirm=true` et affiche le récapitulatif sans rien enregistrer.
3. **Confirmation** : l'utilisateur répond *« Oui, confirme »* → l'assistant rappelle `log_surf_session` avec `confirm: true` et `confirmToken`. La fiche apparaît aussitôt sur `/spots/hossegor-la-graviere` et dans `/dashboard` avec la source `mcp`.

## Tests

```bash
npx vitest run src/lib/mcp src/app/api/mcp
```

Couvre la sécurité (`security.test.ts`), la résolution floue et recommandations (`spots.test.ts`), les 5 outils (`tools.test.ts`) et le transport HTTP Streamable avec auth Bearer + rate limit (`route.test.ts`).
