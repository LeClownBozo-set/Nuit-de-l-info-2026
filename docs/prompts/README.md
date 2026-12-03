# Prompts initiaux de l'équipe Nuit du Goon (Nuit de l'Info 2026)

Chaque personne ouvre **son** fichier et colle tout son contenu dans son IA (Claude ou Gemini). Le contexte commun est déjà inclus dans chaque fichier.

| # | Rôle | Défi | IA |
|---|---|---|---|
| 1 | [Lead technique, socle et usine Toyota](01-lead-technique-socle-et-usine-toyota.md) | Toyota (TPS) | Claude |
| 2 | [Pré-session : spots et conditions](02-pre-session-spots-et-conditions.md) | Sujet national | Gemini ou Claude |
| 3 | [Post-session : débrief en 30 secondes](03-post-session-debrief-en-30-secondes.md) | Sujet national | Gemini ou Claude |
| 4 | [Données Surfrider et Data Detective](04-donnees-surfrider-et-data-detective.md) | BGH Data Detective | Claude ou Gemini |
| 5 | [Serveur MCP](05-serveur-mcp.md) | Cyberg « IA qu'à demander » | Claude |
| 6 | [Casino, Spot Odds et cartes](06-casino-spot-odds-et-cartes.md) | CGI « All in sur l'UX » | Gemini ou Claude |
| 7 | [GreenSkill et qualité du code](07-greenskill-et-qualite-du-code.md) | Salvia GreenSkill (+ couverture Toyota) | Claude (obligatoire) |
| 8 | [Équipement caméléon](08-equipement-cameleon.md) | Decathlon Smart description | Gemini ou Claude |

Le contexte commun seul est dans [00-contexte-commun.md](00-contexte-commun.md).

## Avant 21h
1. La personne 1 pousse le squelette sur main (types, mocks, AGENTS.md). Les autres attendent ce push pour créer leur branche.
2. La personne 1 s'occupe de l'inscription Toyota, de SonarCloud, du secret SONAR_TOKEN et de la protection de main, puis ajoute les 7 autres comme collaborateurs.
3. Clé Gemini : la mettre en GEMINI_API_KEY dans Vercel et dans le .env.local de chacun.

## ⚠️ À vérifier avec l'orga
Le site indique « au maximum 5 défis ». Notre plan en compte 6 avec Toyota. Si la limite est confirmée, on lâche Decathlon et la personne 8 passe en renfort sur le casino.
