# Données

Ce qu'on lit en base et ce qu'on renvoie au client doit correspondre à ce qu'on affiche. Une liste de 20 sessions n'a pas besoin des 10 000 autres, ni de toutes leurs colonnes.

## Requête qui sélectionne tout

**Détection**
- Scanner : règle `select-all` (`SELECT *`, `db.select().from(...)` sans `.limit()`).
- Fonctions de `src/lib/data/` appelées sans filtre : `grep -rnE "listSessions\(\s*(\{\s*\})?\s*\)" src`.

**Mauvais**
```ts
const sessions = await db.select().from(sessionsTable);
const count = sessions.length;
```

**Bon**
```ts
const [{ count }] = await db
  .select({ count: sql<number>`count(*)` })
  .from(sessionsTable)
  .where(eq(sessionsTable.spotId, spotId));
```
Agréger en base (`count`, `avg`, `GROUP BY`) plutôt que charger les lignes pour les compter en JS. Ne sélectionner que les colonnes affichées.

**Mesure** : nombre de lignes lues et temps de la requête, ou taille du tableau renvoyé par la couche données en mémoire.

## Absence de pagination

**Détection** : routes API, outils MCP ou pages qui renvoient une liste de sessions sans `limit`, `page` ou `cursor` dans leurs paramètres.

**Bon** : pagination par curseur sur `(date, id)`, avec une limite par défaut (50 par exemple) et un plafond côté serveur, même si le client demande plus.
```ts
const pageSize = Math.min(filter.limit ?? 50, 200);
```
Pour l'outil MCP qui liste les sessions, la limite protège aussi le contexte de l'IA qui l'appelle.

**Mesure** : taille de la réponse (`curl -s <url> | wc -c`) et temps de réponse.

## Payload d'API trop gros

**Détection** : réponses qui renvoient l'objet complet (`SurfSession` entière, `provenance.sessionIds` avec des centaines d'id) alors que l'écran n'en affiche que quelques champs. Comparer ce que renvoie la route et ce que le composant lit.

**Mauvais** : `/api/spots` renvoie chaque spot avec toutes ses sessions pour afficher une carte avec un nom et une hauteur de houle.

**Bon** : un type de réponse dédié à l'écran.
```ts
type SpotCard = Pick<Spot, 'id' | 'name' | 'city'> & { waveHeightM: number; sessionsCount: number };
```
Côté Open-Meteo, ne demander que les variables et l'horizon utilisés (`hourly=wave_height,wave_period,wave_direction`, `forecast_days=2`) : la réponse par défaut est bien plus grosse.

**Mesure** : taille de la réponse avant/après, en octets, avec `curl -s <url> | wc -c` ou l'onglet Réseau.

## Données recalculées au lieu d'être stockées

**Détection** : `getSpotStats` ou un score de qualité recalculé depuis toutes les sessions à chaque visite de page.

**Bon** : mettre le résultat en cache et l'invalider quand une session est créée (`revalidateTag` ou `revalidatePath` après `createSession`), ou le recalculer de façon incrémentale.

**Mesure** : temps de réponse de la page et nombre d'appels à la fonction de calcul pour 10 visites.
