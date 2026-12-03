# Sécurité

## Signaler une vulnérabilité

Ne publiez pas de ticket public. Utilisez le signalement privé de GitHub
(onglet **Security**, puis **Report a vulnerability**) ou prévenez directement
le lead technique de l'équipe. Indiquez la page ou la route concernée, les étapes
pour reproduire et l'impact supposé. Nous répondons pendant la durée de l'événement.

## Secrets

- Les clés (ex. `GEMINI_API_KEY`) vont **uniquement** dans `.env.local`, jamais dans le code.
- `.env*` est ignoré par Git ; seul `.env.example` (sans valeurs réelles) est versionné.
- En production, les variables sont définies dans les paramètres du projet Vercel.
- Les clés ne sont utilisées que côté serveur (pas de préfixe `NEXT_PUBLIC_`).
- L'application doit fonctionner sans clé : repli sans IA si la clé manque.

## Rotation des clés

Si une clé a fuité (commit, capture d'écran, log, message) :

1. **Révoquez-la immédiatement** dans la console du fournisseur (Google AI Studio pour Gemini).
2. Générez une nouvelle clé et mettez à jour `.env.local` et les variables Vercel, puis redéployez.
3. Supprimer le commit ne suffit pas : l'historique d'un repo public est déjà copié. Considérez la clé comme compromise.
4. Prévenez l'équipe et notez l'incident dans la PR de correction.

## Dépendances

Dependabot propose chaque semaine les mises à jour npm et GitHub Actions.
`npm audit` doit rester sans vulnérabilité haute ou critique.
