# Déploiement sur Vercel

Le règlement de la Nuit de l'Info exige une **URL publique permanente**. Line-up est déployé sur Vercel à partir de la branche `main` du repo GitHub.

> Ce document décrit la procédure. Il ne dit pas qu'elle a été faite : l'état réel se lit dans la [checklist](#checklist).

## 1. Lier le repo GitHub

1. Sur [vercel.com/new](https://vercel.com/new), se connecter avec GitHub et importer `Z3phyr1s/Nuit-du-goon-2026`. Il faut les droits d'administration sur le repo, ou que le propriétaire autorise l'application Vercel.
2. Framework : **Next.js** (détecté automatiquement). Laisser les réglages par défaut :
   - Root Directory : `./` (le projet est à la racine)
   - Install Command : `npm install` (lance aussi le script `prepare`, sans effet hors d'un dépôt git)
   - Build Command : `npm run build`
   - Output : géré par Next.js
3. Version de Node : 22 (`Settings → Build and Deployment → Node.js Version`), comme la CI.
4. Branche de production : `main`. Chaque PR obtient un déploiement de prévisualisation.

## 2. Variables d'environnement

`Settings → Environment Variables`. Ne jamais les écrire dans le code : `.env*` est ignoré par git, seul `.env.example` est versionné.

| Variable | Obligatoire | Environnements | Rôle | Sans elle |
|---|---|---|---|---|
| `GEMINI_API_KEY` | non, mais conseillée | Production, Preview | clé de l'API Gemini ([aistudio.google.com/apikey](https://aistudio.google.com/apikey)) | l'appli marche, avec les replis sans IA |
| `GEMINI_MODEL` | non | Production, Preview | modèle Gemini | `gemini-2.5-flash` |
| `MCP_API_KEY` | oui dès que le MCP est en ligne | Production | jeton exigé par les outils MCP qui écrivent (personne 5) | les outils d'écriture MCP doivent refuser l'appel |
| `DATABASE_URL` | non | Production | chaîne de connexion Postgres (par exemple Neon via le Marketplace Vercel) | store en mémoire amorcé par les données de démo |

À savoir :

- **Le support Postgres est prévu, pas encore sur `main`.** Tant qu'il n'est pas livré, `DATABASE_URL` n'a aucun effet.
- **Le store mémoire n'est pas persistant** : sur Vercel, chaque instance de fonction a sa propre mémoire, qui repart des données de démo à chaque démarrage à froid. Une fiche saisie peut donc disparaître ou n'être visible que sur une instance. C'est acceptable pour une démo, pas pour de la collecte réelle.
- Une variable modifiée ne s'applique qu'aux **nouveaux déploiements** : redéployer après tout changement (`Deployments → … → Redeploy`).
- Générer `MCP_API_KEY` avec une valeur aléatoire longue, par exemple `openssl rand -hex 32`, et ne la transmettre qu'aux personnes qui configurent le client MCP.

## 3. Vérifications après déploiement

Sur l'URL de production (à reporter dans le [README](../README.md)) :

1. **Build** : le déploiement est `Ready`, sans erreur dans les logs de build.
2. **Accueil** : `/` affiche la liste des spots.
3. **Page spot** : `/spots/biarritz-cote-des-basques` répond (200), et un identifiant inconnu comme `/spots/inconnu` renvoie la page 404.
4. **Navigation** : chaque entrée du menu répond sans erreur (débrief, historique, dashboard, collection, équipement).
5. **IA** : quand une fonctionnalité IA est livrée, vérifier qu'elle répond avec la clé, puis qu'elle bascule sur son repli si on retire la clé dans un déploiement de prévisualisation.
6. **Conditions** : quand Open-Meteo est branché, les conditions affichées portent l'origine `live` ; sinon `mock`.
7. **MCP** : quand l'endpoint est livré, suivre la procédure de `docs/MCP.md` (rédigé par la personne 5) et vérifier qu'un outil d'écriture sans `MCP_API_KEY` est refusé.
8. **Export** : quand la route d'export est livrée, télécharger un CSV et un JSON depuis le dashboard.
9. **Logs** : `Logs` du projet Vercel, aucune erreur 500 pendant ce parcours.
10. **Mobile** : ouvrir l'URL sur un téléphone, vérifier l'affichage et la navigation au clavier sur ordinateur.

## 4. Rollback

Si un déploiement casse la production :

1. **Revenir tout de suite** : `Deployments`, choisir le dernier déploiement de production sain, menu `…` → **Instant Rollback** (ou **Promote to Production**). L'URL de production pointe à nouveau sur l'ancienne version en quelques secondes, sans rebuild.
2. En ligne de commande, l'équivalent est `vercel rollback <url-du-deploiement-sain>`.
3. **Corriger dans git** : un `git revert` du commit fautif, poussé sur `main` après `npm run check`. Jamais de `--force`.
4. Après un Instant Rollback, Vercel peut suspendre la promotion automatique des nouveaux déploiements de `main`. Une fois le correctif déployé et vérifié, le promouvoir manuellement (`Promote to Production`) pour réactiver la mise en production automatique.
5. Une variable d'environnement fautive se corrige dans `Settings → Environment Variables`, puis on redéploie.

## Checklist

À cocher à la main. Aucune case n'est cochée d'avance.

- [ ] Projet Vercel créé et lié au repo GitHub
- [ ] Node 22 sélectionné
- [ ] `GEMINI_API_KEY` renseignée (Production et Preview)
- [ ] `GEMINI_MODEL` renseignée ou laissée par défaut
- [ ] `MCP_API_KEY` générée et renseignée
- [ ] `DATABASE_URL` renseignée (seulement quand le support Postgres est sur `main`)
- [ ] Premier déploiement de production `Ready`
- [ ] URL de production reportée dans le README
- [ ] Vérifications après déploiement faites
- [ ] Un déploiement sain repéré pour un rollback éventuel pendant la démo
