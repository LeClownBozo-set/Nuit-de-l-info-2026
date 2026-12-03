# Line-up : suivre l'activité des surfeurs et leur exposition au milieu

Projet de l'équipe **Nuit du Goon** pour la Nuit de l'Info 2026, sujet n°3 porté par **Surfrider Foundation Europe**.

Line-up accompagne les surfeur·euse·s **avant** leur session (houle, marée, vent, qualité de l'eau) et **après** (débrief en 30 secondes à la place de la fiche papier). Les données sont agrégées et exportables pour appuyer le plaidoyer de Surfrider en faveur d'une surveillance des eaux toute l'année.

## Démarrer
```bash
npm install
cp .env.example .env.local   # puis renseigner GEMINI_API_KEY
npm run dev
```

## Stack
Next.js (App Router) + TypeScript strict + Tailwind, tests Vitest + couverture v8, API Gemini côté serveur, Open-Meteo pour la houle et la météo, déploiement Vercel.

## Organisation
- Contexte, contrat de données et règles d'équipe : [AGENTS.md](AGENTS.md)
- Prompts de départ par rôle : [docs/prompts/](docs/prompts/)

## Défis
Les sections détaillées (MCP, GreenSkill, casino, Data Detective, équipement caméléon, qualité Toyota) sont ajoutées au fil de la nuit.
