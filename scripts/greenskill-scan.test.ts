import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { findLoopBodies, maskSource, parseArgs, scanPaths, scanSource } from '../.claude/skills/greenskill-analyser/scripts/scan.mjs';

const rulesIn = (source: string, file?: string) => scanSource(source, file).map((f) => f.rule);

describe('maskSource', () => {
  it('efface commentaires et contenu des chaînes en gardant longueur et lignes', () => {
    const source = "const a = 'fetch(x)'; // fetch(y)\n/* fetch(z) */ const b = 1;";
    const masked = maskSource(source);
    expect(masked).toHaveLength(source.length);
    expect(masked.split('\n')).toHaveLength(2);
    expect(masked).not.toContain('fetch');
    expect(masked.slice(0, 21)).toBe("const a = '        ';");
  });

  it('garde les chaînes avec keepStrings', () => {
    expect(maskSource("f('a') // b", { keepStrings: true })).toBe("f('a')     ");
  });
});

describe('findLoopBodies', () => {
  it('repère les boucles for, while, do et les méthodes de tableau', () => {
    const kinds = findLoopBodies('for (;;) {} while (x) y(); do {} while (z); a.map((v) => v);').map((l) => l.kind);
    expect(kinds).toEqual(expect.arrayContaining(['for', 'while', 'do', 'map']));
  });
});

describe('scanSource', () => {
  it('signale un appel réseau dans une boucle, pas en dehors', () => {
    const inLoop = `for (const spot of spots) {\n  await getConditions(spot.id);\n}`;
    expect(rulesIn(inLoop)).toContain('network-call-in-loop');
    expect(rulesIn(inLoop)).not.toContain('await-in-loop');
    expect(rulesIn('const c = await getConditions(id);')).not.toContain('network-call-in-loop');
  });

  it('signale un fetch serveur sans revalidate', () => {
    const url = "'https://marine-api.open-meteo.com/v1/marine'";
    expect(rulesIn(`await fetch(${url});`)).toContain('fetch-without-cache');
    expect(rulesIn(`await fetch(${url}, { next: { revalidate: 3600 } });`)).not.toContain('fetch-without-cache');
    expect(rulesIn(`'use client';\nawait fetch('/api/spots');`)).not.toContain('fetch-without-cache');
    expect(rulesIn(`const get = unstable_cache(() => fetch(${url}));`)).not.toContain('fetch-without-cache');
  });

  it('signale un await séquentiel dans une boucle for', () => {
    expect(rulesIn('for (const id of ids) {\n  await db.query(id);\n}')).toContain('await-in-loop');
    expect(rulesIn('await Promise.all(ids.map((id) => db.query(id)));')).not.toContain('await-in-loop');
  });

  it('signale les requêtes sans projection ni limite', () => {
    expect(rulesIn('sql`SELECT * FROM sessions`;')).toContain('select-all');
    expect(rulesIn('db.select().from(sessions);')).toContain('select-all');
    expect(rulesIn('db.select().from(sessions).limit(50);')).not.toContain('select-all');
  });

  it('signale la concaténation de chaîne dans une boucle', () => {
    expect(rulesIn("for (const r of rows) {\n  csv += r.join(',') + '\\n';\n}")).toContain('string-concat-in-loop');
    expect(rulesIn('for (const r of rows) total += r.durationMin;')).not.toContain('string-concat-in-loop');
  });

  it('signale RegExp recréée dans une boucle et la copie JSON', () => {
    expect(rulesIn('items.forEach((w) => new RegExp(w).test(text));')).toContain('regex-in-loop');
    expect(rulesIn('const copy = JSON.parse(JSON.stringify(data));')).toContain('json-deep-copy');
  });

  it('signale les accès disque synchrones', () => {
    expect(rulesIn("const raw = readFileSync('data.json', 'utf8');")).toContain('sync-fs');
  });

  it('signale useEffect sans dépendances', () => {
    expect(rulesIn('useEffect(() => { load(); });')).toContain('effect-without-deps');
    expect(rulesIn('useEffect(() => { load(a, b); }, [a]);')).not.toContain('effect-without-deps');
  });

  it('signale setInterval et addEventListener non nettoyés', () => {
    expect(rulesIn('setInterval(tick, 1000);')).toContain('listener-without-cleanup');
    expect(rulesIn('const t = setInterval(tick, 1000);\nreturn () => clearInterval(t);')).not.toContain(
      'listener-without-cleanup',
    );
    expect(rulesIn("window.addEventListener('resize', onResize);")).toContain('listener-without-cleanup');
    expect(rulesIn("window.addEventListener('resize', onResize, { signal });")).not.toContain(
      'listener-without-cleanup',
    );
  });

  it('signale <img> uniquement dans les fichiers JSX', () => {
    expect(rulesIn('return <img src={url} alt="" />;', 'Card.tsx')).toContain('raw-img');
    expect(rulesIn('const tag = a <img;', 'util.ts')).not.toContain('raw-img');
  });

  it('signale les imports complets de lodash ou moment', () => {
    expect(rulesIn("import _ from 'lodash';")).toContain('heavy-import');
    expect(rulesIn("import moment from 'moment';")).toContain('heavy-import');
    expect(rulesIn("import debounce from 'lodash/debounce';")).not.toContain('heavy-import');
  });

  it('ignore les motifs présents dans les commentaires', () => {
    expect(scanSource('// for (;;) { fetch(url) }\nconst x = 1;')).toEqual([]);
  });

  it('donne fichier, ligne et extrait de code', () => {
    const [finding] = scanSource('const a = 1;\nconst b = JSON.parse(JSON.stringify(a));', 'src/lib/x.ts');
    expect(finding).toMatchObject({ file: 'src/lib/x.ts', line: 2, impact: 'low', family: 'cpu-memoire' });
    expect(finding.code).toBe('const b = JSON.parse(JSON.stringify(a));');
  });
});

describe('scanPaths', () => {
  let dir = '';

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('parcourt les dossiers, ignore tests et node_modules, trie par impact', () => {
    dir = mkdtempSync(join(tmpdir(), 'greenskill-'));
    mkdirSync(join(dir, 'src', 'lib'), { recursive: true });
    mkdirSync(join(dir, 'node_modules', 'pkg'), { recursive: true });
    writeFileSync(join(dir, 'src', 'lib', 'copy.ts'), 'export const c = JSON.parse(JSON.stringify(x));');
    writeFileSync(join(dir, 'src', 'lib', 'spots.ts'), 'for (const s of spots) { fetch(s.url, { cache: "force-cache" }); }');
    writeFileSync(join(dir, 'src', 'lib', 'spots.test.ts'), 'for (;;) { fetch(u); }');
    writeFileSync(join(dir, 'src', 'notes.md'), 'fetch(u)');
    writeFileSync(join(dir, 'node_modules', 'pkg', 'index.js'), 'for (;;) { fetch(u); }');

    const report = scanPaths(['src', 'absent'], dir);

    expect(report.filesScanned).toBe(2);
    expect(report.findings.map((f: { file: string; rule: string }) => [f.file, f.rule])).toEqual([
      ['src/lib/spots.ts', 'network-call-in-loop'],
      ['src/lib/copy.ts', 'json-deep-copy'],
    ]);
    expect(report.summary).toEqual({
      total: 2,
      high: 1,
      medium: 0,
      low: 1,
      byRule: { 'network-call-in-loop': 1, 'json-deep-copy': 1 },
    });
  });
});

describe('parseArgs', () => {
  it('scanne src par défaut', () => {
    expect(parseArgs([])).toEqual({ roots: ['src'], out: null });
  });

  it('sépare les chemins et --out', () => {
    expect(parseArgs(['src/app', '--out', 'r.json', 'src/lib'])).toEqual({
      roots: ['src/app', 'src/lib'],
      out: 'r.json',
    });
  });
});
