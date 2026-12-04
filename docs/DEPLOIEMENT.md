# Déploiement sur Vercel

Le règlement de la Nuit de l'Info exige une **URL publique permanente**. Line-up est déployé sur Vercel à partir de la branche `main` du repo GitHub.

> Ce document décrit la procédure. Il ne dit pas qu'elle a été faite : l'état réel se lit dans la [checklist](#checklist).

## État actuel

- **Production : https://nuitdelinfo-2026.vercel.app** (projet Vercel `nuit-du-goon-2026`, compte Hobby gratuit).
- `MCP_API_KEY` est définie en Production et Preview (valeur secrète, non lisible). La personne 5 peut la remplacer par sa propre valeur : `vercel env rm MCP_API_KEY production`, puis `vercel env add MCP_API_KEY production`.
- `DATABASE_URL` est définie (base Neon Free créée via le Marketplace Vercel) : stockage Postgres en production, vérifiable sur `/api/health?deep=1`.
- `GEMINI_API_KEY` et `GEMINI_MODEL` (`gemini-3.5-flash-lite`) sont définies en Production et Preview.
- Domaine public : `nuitdelinfo-2026.vercel.app`. L'ancien `nuit-du-goon-2026.vercel.app` répond encore (domaine par défaut du projet) mais n'est plus cité.
- **Déploiement automatique actif** : chaque push sur `main` est construit, déployé et testé par GitHub Actions (secret `VERCEL_TOKEN` en place). Le plan Hobby refuse les commits d'autres auteurs que le propriétaire du compte Vercel : le workflow retire donc les métadonnées Git avant l'envoi et transmet le SHA via `APP_COMMIT_SHA`.

## Déploiement automatique par GitHub Actions

Le workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) construit et déploie la production à chaque push sur `main`. Il lui faut un seul secret :

1. Créer un jeton sur [vercel.com/account/tokens](https://vercel.com/account/tokens), avec le compte propriétaire du projet (scope : le compte Hobby, expiration après la Nuit).
2. Le propriétaire du repo GitHub (`LeClownBozo-set`) l'ajoute dans `Settings → Secrets and variables → Actions → New repository secret`, sous le nom **`VERCEL_TOKEN`**.
3. Relancer le workflow « Déploiement Vercel » (onglet Actions → Run workflow) pour vérifier.

Sans ce secret, le workflow s'arrête sans erreur. Un déploiement manuel reste possible depuis un poste lié au projet : `npx vercel deploy --prod`.

## 1. Lier le repo GitHub (intégration native, alternative)

1. Sur [vercel.com/new](https://vercel.com/new), se connecter avec GitHub et importer `LeClownBozo-set/Nuit-de-l-info-2026`. Il faut les droits d'administration sur le repo, ou que le propriétaire autorise l'application Vercel.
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
| `GEMINI_MODEL` | non | Production, Preview | modèle Gemini | `gemini-3.5-flash-lite` (`gemini-2.5-flash` n'est plus ouvert aux nouvelles clés) |
| `MCP_API_KEY` | oui dès que le MCP est en ligne | Production | jeton exigé par les outils MCP qui écrivent (personne 5) | les outils d'écriture MCP doivent refuser l'appel |
| `PSEUDONYM_SALT` | non, mais conseillée | Production, Preview | sel secret HMAC-SHA256 pour pseudonymiser les noms des watermen (personne 4) | hachage local de repli sans sel |
| `DATABASE_URL` | conseillée pour la démo publique | Production, Preview | chaîne de connexion Postgres ; créée automatiquement par l'intégration Neon du Marketplace Vercel (`Storage → Create Database → Neon`) | stockage en mémoire amorcé par les données de démo |

À savoir :

- **Sans `DATABASE_URL`, rien n'est persistant** : sur Vercel, chaque instance de fonction a sa propre mémoire, qui repart des données de démo à chaque démarrage à froid. Une fiche saisie peut disparaître ou n'être visible que sur une instance. Pour la démo publique, brancher une base.
- **Avec `DATABASE_URL`**, les tables sont créées au premier appel (`CREATE TABLE IF NOT EXISTS`) et la table `sessions` est amorcée avec les sessions de démo si elle est vide. Aucune migration à lancer à la main. Détails dans [DATA.md](DATA.md).
- Une variable modifiée ne s'applique qu'aux **nouveaux déploiements** : redéployer après tout changement (`Deployments → … → Redeploy`).
- Générer `MCP_API_KEY` avec une valeur aléatoire longue, par exemple `openssl rand -hex 32`, et ne la transmettre qu'aux personnes qui configurent le client MCP.

## 3. Vérifications après déploiement

Sur l'URL de production (à reporter dans le [README](../README.md)) :

1. **Build** : le déploiement est `Ready`, sans erreur dans les logs de build.
2. **Accueil** : `/` affiche la liste des spots.
3. **Page spot** : `/spots/biarritz-cote-des-basques` répond (200), et un identifiant inconnu comme `/spots/inconnu` renvoie la page 404.
4. **Persistance** (avec `DATABASE_URL`, quand le débrief est livré) : une fiche saisie est toujours visible après un rechargement et depuis un autre appareil.
5. **Navigation** : chaque entrée du menu répond sans erreur (débrief, historique, dashboard, collection, équipement).
6. **IA** : quand une fonctionnalité IA est livrée, vérifier qu'elle répond avec la clé, puis qu'elle bascule sur son repli si on retire la clé dans un déploiement de prévisualisation.
7. **Conditions** : quand Open-Meteo est branché, les conditions affichées portent l'origine `live` ; sinon `mock`.
8. **MCP** : quand l'endpoint est livré, suivre la procédure de `docs/MCP.md` (rédigé par la personne 5) et vérifier qu'un outil d'écriture sans `MCP_API_KEY` est refusé.
9. **Export** : quand la route d'export est livrée, télécharger un CSV et un JSON depuis le dashboard.
10. **Logs** : `Logs` du projet Vercel, aucune erreur 500 pendant ce parcours.
11. **Mobile** : ouvrir l'URL sur un téléphone, vérifier l'affichage et la navigation au clavier sur ordinateur.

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
- [ ] Base Neon créée et `DATABASE_URL` renseignée
- [ ] Premier déploiement de production `Ready`
- [ ] URL de production reportée dans le README
- [ ] Vérifications après déploiement faites
- [ ] Un déploiement sain repéré pour un rollback éventuel pendant la démo
