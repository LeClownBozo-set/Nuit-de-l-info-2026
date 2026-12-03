# Front : React et Next.js

Côté client, le coût se paie sur le téléphone du surfeur, souvent en 4G sur le parking du spot : JS à télécharger et à exécuter, rendus en trop, batterie.

## Composant client qui pourrait être serveur

Un composant serveur n'envoie pas de JS au navigateur.

**Détection** : fichiers marqués `'use client'` sans hook ni gestionnaire d'événement.
```sh
grep -rlE "^['\"]use client['\"]" src | xargs grep -LE "use[A-Z]\w*\(|on[A-Z]\w*=|window\.|document\."
```

**Mauvais** : une page entière en `'use client'` pour un seul bouton.

**Bon** : retirer `'use client'` de la page et isoler la partie interactive dans un petit composant client.

**Mesure** : JS transféré sur la page (onglet Réseau, filtre JS, cache désactivé) et taille de `.next/static/chunks` après `npm run build`.

## useEffect sans dépendances ou avec de mauvaises dépendances

**Détection**
- Scanner : règle `effect-without-deps`.
- Dépendances qui changent à chaque rendu : objet ou fonction créés dans le composant et passés au tableau de dépendances.

**Mauvais**
```tsx
useEffect(() => {
  fetch(`/api/conditions/${spotId}`).then(...);
});
```
Un appel réseau après chaque rendu, y compris ceux causés par sa propre réponse.

**Bon**
```tsx
useEffect(() => {
  const controller = new AbortController();
  fetch(`/api/conditions/${spotId}`, { signal: controller.signal }).then(...);
  return () => controller.abort();
}, [spotId]);
```
Encore mieux : charger la donnée dans un composant serveur et la passer en props.

**Mesure** : nombre de requêtes pour un affichage de la page (onglet Réseau), nombre de rendus (Profiler).

## Timers et écouteurs non nettoyés

Ils survivent au démontage du composant : fuite mémoire et CPU qui tourne pour rien.

**Détection** : scanner, règle `listener-without-cleanup`, et `grep -rnE "setInterval|setTimeout|addEventListener|subscribe\(" src`.

**Mauvais**
```tsx
useEffect(() => {
  setInterval(spinWheel, 50);
  window.addEventListener('resize', onResize);
}, []);
```

**Bon**
```tsx
useEffect(() => {
  const id = setInterval(spinWheel, 50);
  window.addEventListener('resize', onResize);
  return () => {
    clearInterval(id);
    window.removeEventListener('resize', onResize);
  };
}, []);
```
Pour une animation : `requestAnimationFrame` (mis en pause par le navigateur quand l'onglet est caché) ou une animation CSS plutôt qu'un `setInterval` court.

**Mesure** : onglet Performance ou Mémoire du navigateur, aller-retour 10 fois sur la page, comparer le tas et le nombre d'écouteurs.

## Re-rendus en cascade

**Détection** : Profiler des React DevTools, option « Highlight updates ». Causes fréquentes : état placé trop haut, contexte qui contient un objet recréé à chaque rendu, fonction ou objet passé en prop à une liste.

**Bon** : descendre l'état au plus près de son usage, mémoïser la valeur du contexte, découper le contexte. Avec le React Compiler activé, vérifier d'abord ce qu'il fait déjà.

**Mesure** : nombre de rendus des composants pour une même interaction, dans le Profiler.

## Images non optimisées

**Détection** : scanner, règle `raw-img`, et les images lourdes de `public/` : `find public -type f -size +200k`.

**Mauvais** : `<img src="/spots/la-torche.jpg">`, photo de 3 Mo affichée en 300 px.

**Bon** : `next/image` avec `width`, `height` (ou `fill` et `sizes`) : redimensionnement, AVIF/WebP, chargement différé. `priority` seulement pour l'image visible au chargement. Pour les webcams : une vignette, et le flux seulement au clic.

**Mesure** : poids des images transférées sur la page (onglet Réseau, filtre Img).

## Bibliothèques trop lourdes

**Détection**
- Scanner : règle `heavy-import` (lodash, moment).
- Lire les `dependencies` de `package.json` et vérifier la taille de chaque nouvelle dépendance (bundlephobia ou taille dans `node_modules`).
- Bibliothèque de graphiques ou de carte importée dans une page qui ne l'affiche pas tout de suite.

**Bon**
- API natives : `Intl.DateTimeFormat`, `Intl.NumberFormat`, `Array.prototype.toSorted`, `structuredClone`.
- Import ciblé : `import debounce from 'lodash/debounce'`.
- Chargement différé pour ce qui n'est pas visible au premier affichage : `const Map = dynamic(() => import('./SpotMap'), { ssr: false })`.

**Mesure** : taille de `.next/static/chunks` après `npm run build` et JS transféré sur la page concernée.
