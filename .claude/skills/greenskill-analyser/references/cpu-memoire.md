# CPU et mémoire

Ces coûts grossissent avec le nombre de sessions. Avec 60 sessions de démo ils sont invisibles, avec plusieurs années de remontées Surfrider ils ne le sont plus. Toujours mesurer sur un jeu réaliste d'au moins 10 000 sessions, généré à partir des mocks.

## Concaténation de chaîne dans une boucle

Cas typique : l'export CSV des sessions.

**Détection**
- Scanner : règle `string-concat-in-loop`.
- `grep -rnE "\+= *[\`'\"]" src`

**Mauvais**
```ts
let csv = 'date;spot;duree\n';
for (const s of sessions) {
  csv += `${s.date};${s.spotId};${s.durationMin}\n`;
}
```

**Bon**
```ts
const lines = sessions.map((s) => `${s.date};${s.spotId};${s.durationMin}`);
const csv = ['date;spot;duree', ...lines].join('\n');
```
Pour un export complet, voir « Export chargé en mémoire » plus bas.

**Mesure** : temps et `heapUsed` de la génération sur 10 000 sessions.

## Export chargé en mémoire

`JSON.stringify` ou la construction du CSV complet avant envoi met tout l'export en mémoire, en plus des données source.

**Détection** : `grep -rnE "JSON\.(stringify|parse)" src`, puis regarder les routes d'export (`exportSessions`) et les gros tableaux.

**Mauvais**
```ts
export async function GET() {
  const sessions = await listSessions({});
  return new Response(JSON.stringify(sessions));
}
```

**Bon** : envoyer en flux, ligne par ligne.
```ts
export async function GET() {
  const sessions = await listSessions({});
  const encoder = new TextEncoder();
  let i = 0;
  const stream = new ReadableStream({
    pull(controller) {
      if (i === 0) controller.enqueue(encoder.encode(`${CSV_HEADER}\n`));
      if (i >= sessions.length) return controller.close();
      controller.enqueue(encoder.encode(`${toCsvLine(sessions[i++])}\n`));
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
}
```
Si la couche données sait lire par pages ou par curseur, lire aussi la source par morceaux.

**Mesure** : pic de `heapUsed` et temps jusqu'au premier octet, sur 10 000 sessions.

## Tri ou filtre recalculé à chaque rendu

**Détection** : `.sort(`, `.filter(`, `.reduce(` dans le corps d'un composant, hors `useMemo`. `grep -rnE "\.(sort|filter|reduce)\(" src/app src/components`.

**Mauvais**
```tsx
function SessionList({ sessions, spotId }: Props) {
  const visible = sessions.filter((s) => s.spotId === spotId).sort(byDateDesc);
  ...
}
```
`.sort()` trie aussi le tableau reçu en place, ce qui modifie les props.

**Bon**
- Si c'est un composant serveur : rien à faire, il ne se re-rend pas côté client.
- Sinon : faire le tri côté serveur ou dans la couche données, ou `useMemo(() => ..., [sessions, spotId])` et `toSorted()` au lieu de `sort()`.
- Si le React Compiler est activé (`reactCompiler` dans `next.config`), il mémoïse déjà : ne pas ajouter de `useMemo`.

**Mesure** : temps de rendu du composant dans le Profiler des React DevTools pour une même interaction.

## Même calcul refait plusieurs fois

`getSpotStats` recalculé pour chaque carte, ou un `topProducts` recalculé dans plusieurs composants.

**Bon** : calculer une fois, en haut de l'arbre ou dans la couche données, et passer le résultat.

**Mesure** : nombre d'appels à la fonction de calcul (espion Vitest) pour un rendu de page.

## RegExp recréée dans une boucle

**Détection** : scanner, règle `regex-in-loop`.

**Bon** : construire la `RegExp` une fois, hors de la boucle ou au niveau du module. Attention au drapeau `g` sur une regex partagée : `lastIndex` persiste entre deux `test()`.

**Mesure** : temps de la fonction sur 10 000 entrées.

## Copie profonde par JSON

**Détection** : scanner, règle `json-deep-copy`.

**Bon** : `structuredClone(obj)`, ou mieux, ne pas copier si l'objet n'est pas modifié ensuite.

**Mesure** : temps et `heapUsed` sur l'objet réel.

## Gabarit de mesure

```ts
import { performance } from 'node:perf_hooks';

function measure(label: string, fn: () => unknown, runs = 5) {
  const times: number[] = [];
  let heap = 0;
  for (let i = 0; i < runs; i++) {
    const before = process.memoryUsage().heapUsed;
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
    heap = Math.max(heap, process.memoryUsage().heapUsed - before);
  }
  times.sort((a, b) => a - b);
  return { label, medianMs: times[Math.floor(runs / 2)], heapDeltaMb: heap / 1e6 };
}
```
Le delta de `heapUsed` dépend du ramasse-miettes : le prendre comme un ordre de grandeur et lancer Node avec `--expose-gc` puis `global.gc()` avant chaque essai si l'écart est faible.
