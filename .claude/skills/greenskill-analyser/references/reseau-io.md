# Réseau et I/O

Le poste le plus coûteux de l'appli : chaque appel part sur le réseau, réveille un serveur distant et fait attendre l'utilisateur. Open-Meteo est gratuit mais limité en nombre d'appels, Gemini est facturé.

## Appel réseau dans une boucle

Typiquement : les conditions de chaque spot de la page d'accueil chargées une par une.

**Détection**
- Scanner : règle `network-call-in-loop`.
- `grep -rnE "for \(|\.(map|forEach)\(" src | grep -E "fetch|getConditions|askGemini"` pour les cas sur une ligne.
- Lire aussi les fonctions appelées dans une boucle : `getConditions(spot.id)` peut cacher un `fetch`.

**Mauvais**
```ts
const conditions = await Promise.all(
  spots.map((spot) =>
    fetch(`${MARINE_URL}?latitude=${spot.lat}&longitude=${spot.lon}&hourly=wave_height`),
  ),
);
```
8 spots, 8 requêtes, à chaque affichage.

**Bon** : les API Open-Meteo acceptent plusieurs points dans un seul appel (latitudes et longitudes séparées par des virgules) et renvoient un tableau dans le même ordre.
```ts
const lat = spots.map((s) => s.lat).join(',');
const lon = spots.map((s) => s.lon).join(',');
const res = await fetch(`${MARINE_URL}?latitude=${lat}&longitude=${lon}&hourly=wave_height`, {
  next: { revalidate: 3600 },
});
const perSpot: MarineResponse[] = await res.json();
```
Pour Gemini : un seul prompt qui traite la liste plutôt qu'un appel par élément.

**Mesure** : nombre d'appels pour un rendu de la page (voir « Compter les appels » en bas).

## Donnée externe sans cache

Houle, vent et marée bougent à l'échelle de l'heure. Les redemander à chaque visite ne sert à rien. Le cache Open-Meteo est imposé par l'équipe.

**Détection**
- Scanner : règle `fetch-without-cache`.
- `grep -rn "open-meteo" src` puis vérifier chaque appel.
- Vérifier la version de Next dans `package.json` : depuis Next 15, `fetch` n'est plus mis en cache par défaut.

**Mauvais**
```ts
const res = await fetch(url);
```

**Bon**, selon la configuration du projet :
```ts
// Cache de fetch
const res = await fetch(url, { next: { revalidate: 3600 } });

// Ou, si cacheComponents est activé dans next.config
async function getMarine(lat: string, lon: string) {
  'use cache';
  cacheLife('hours');
  return (await fetch(buildUrl(lat, lon))).json();
}
```
Hors Next (serveur MCP, script) : un `Map` en mémoire avec une date d'expiration suffit.

**Mesure** : nombre d'appels sortants pour 10 rendus successifs de la page, avant/après.

## Polling au lieu de cache

**Détection** : `grep -rn "setInterval" src` sur un code qui refait un `fetch`.

**Mauvais** : le client redemande les conditions toutes les 30 s alors qu'elles changent toutes les heures.

**Bon** : rendu côté serveur avec revalidation. S'il faut vraiment rafraîchir côté client, un intervalle aligné sur la fréquence de mise à jour de la donnée (une heure), suspendu quand l'onglet est caché (`document.visibilityState`).

**Mesure** : requêtes émises en 5 minutes d'onglet ouvert (onglet Réseau du navigateur).

## N+1 sur la base

Une requête pour la liste, puis une requête par élément.

**Détection**
- Scanner : règle `await-in-loop`.
- `grep -rnE "await (db|getSpot|getSpotStats|listSessions)" src` dans une boucle.

**Mauvais**
```ts
for (const spot of spots) {
  stats.push(await getSpotStats(spot.id));
}
```

**Bon** : une seule requête groupée (`WHERE spot_id IN (...)`, `GROUP BY spot_id`) exposée par la couche données, par exemple `getStatsForSpots(ids)`. La couche `src/lib/data/` appartient à la personne 1 : proposer l'ajout, ne pas l'écrire seul.

**Mesure** : nombre de requêtes pour une page, via un compteur dans le mock de la couche données.

## Absence de batch en écriture

**Détection** : `createSession(` ou `insert(` dans une boucle (import CSV, seed, outil MCP qui reçoit plusieurs sessions).

**Bon** : une insertion multiple (`db.insert(table).values(rows)`), dans une transaction.

**Mesure** : temps d'import de 1 000 sessions.

## I/O disque synchrone

**Détection** : scanner, règle `sync-fs`.

**Bon** : lire le fichier une fois au chargement du module et garder le résultat en mémoire, ou `fs/promises` si la lecture doit rester par requête.

**Mesure** : temps de réponse de la route sous 20 requêtes simultanées.

## Compter les appels

Test réutilisable pour verrouiller le gain :

```ts
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.restoreAllMocks());

it('charge les conditions des 8 spots en un seul appel', async () => {
  const fetchSpy = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(JSON.stringify(marineFixture)));
  await loadSpotsConditions(spots);
  expect(fetchSpy).toHaveBeenCalledTimes(1);
});
```
Relever le nombre d'appels avant la correction (en adaptant l'assertion), puis après.
