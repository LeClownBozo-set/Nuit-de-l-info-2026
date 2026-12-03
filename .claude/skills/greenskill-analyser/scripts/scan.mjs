#!/usr/bin/env node
// Premier passage statique du skill greenskill-analyser.
// Repère des motifs connus et sort un rapport JSON. Ce sont des pistes,
// pas des verdicts : le skill relit chaque ligne avant de proposer une correction.
//
// Usage : node .claude/skills/greenskill-analyser/scripts/scan.mjs [chemins...] [--out rapport.json]

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);
const IGNORED_DIRS = new Set(['node_modules', '.next', '.git', '.vercel', 'coverage', 'dist', 'build']);
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;
const IMPACT_ORDER = { high: 0, medium: 1, low: 2 };
const SEQUENTIAL_LOOPS = new Set(['for', 'while', 'do']);
const NETWORK_CALL = String.raw`(?:fetch|askGemini|getConditions|axios\.\w+)\s*\(`;
const CLIENT_DIRECTIVE = /^(['"])use client\1/m;

// Commentaires et chaînes : on les remplace par des espaces (longueur et retours
// à la ligne conservés) pour que les index et numéros de ligne restent justes.
const TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[\s\S]|[^`\\])*`/g;
const blank = (text) => text.replace(/[^\n]/g, ' ');

export function maskSource(source, { keepStrings = false } = {}) {
  return source.replace(TOKEN, (token) => {
    if (token.startsWith('/')) return blank(token);
    if (keepStrings) return token;
    return token[0] + blank(token.slice(1, -1)) + token.at(-1);
  });
}

const PAIRS = { '(': ')', '{': '}', '[': ']' };

function findClosing(text, open) {
  const opening = text[open];
  const closing = PAIRS[opening];
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === opening) depth++;
    else if (text[i] === closing && --depth === 0) return i;
  }
  return text.length;
}

function indexesOf(text, regex) {
  return [...text.matchAll(regex)].map((match) => match.index);
}

// Corps des boucles, sous forme d'intervalles [start, end] dans le texte masqué.
export function findLoopBodies(masked) {
  const bodies = [];
  for (const match of masked.matchAll(/\b(for|while)\s*\(/g)) {
    const headEnd = findClosing(masked, match.index + match[0].length - 1);
    let start = headEnd + 1;
    while (/\s/.test(masked[start] ?? '')) start++;
    const end = masked[start] === '{' ? findClosing(masked, start) : masked.indexOf(';', start);
    bodies.push({ kind: match[1], start, end: end === -1 ? masked.length : end });
  }
  for (const match of masked.matchAll(/\bdo\s*\{/g)) {
    const start = match.index + match[0].length - 1;
    bodies.push({ kind: 'do', start, end: findClosing(masked, start) });
  }
  for (const match of masked.matchAll(/\.(forEach|map|flatMap|filter|reduce|some|every|find)\s*\(/g)) {
    const start = match.index + match[0].length - 1;
    bodies.push({ kind: match[1], start, end: findClosing(masked, start) });
  }
  return bodies;
}

function matchesInLoops({ masked, loops }, regex, kinds) {
  return indexesOf(masked, regex).filter((index) =>
    loops.some((loop) => (!kinds || kinds.has(loop.kind)) && loop.start < index && index < loop.end),
  );
}

function callArguments({ masked, code }, index) {
  const open = masked.indexOf('(', index);
  return code.slice(open, findClosing(masked, open));
}

function countTopLevelCommas(text, open) {
  const close = findClosing(text, open);
  let depth = 0;
  let commas = 0;
  for (let i = open + 1; i < close; i++) {
    if ('([{'.includes(text[i])) depth++;
    else if (')]}'.includes(text[i])) depth--;
    else if (text[i] === ',' && depth === 0) commas++;
  }
  return commas;
}

export const RULES = [
  {
    id: 'network-call-in-loop',
    family: 'reseau',
    impact: 'high',
    hint: "Un appel réseau par itération. Regrouper (Open-Meteo accepte plusieurs latitude/longitude séparées par des virgules), mettre en cache par clé ou sortir l'appel de la boucle.",
    find: (ctx) => matchesInLoops(ctx, new RegExp(String.raw`\b${NETWORK_CALL}`, 'g')),
  },
  {
    id: 'fetch-without-cache',
    family: 'reseau',
    impact: 'high',
    hint: "fetch côté serveur sans cache : Next.js refait l'appel à chaque requête. Ajouter { next: { revalidate: N } } ou passer par unstable_cache.",
    find: (ctx) => {
      if (ctx.isClient || /unstable_cache|(['"])use cache\1/.test(ctx.source)) return [];
      return indexesOf(ctx.masked, /\bfetch\s*\(/g).filter(
        (index) => !/revalidate|cache\s*:/.test(callArguments(ctx, index)),
      );
    },
  },
  {
    id: 'await-in-loop',
    family: 'reseau',
    impact: 'medium',
    hint: 'Attentes séquentielles dans une boucle, souvent un N+1 sur la base. Charger en une requête (IN, jointure) ou traiter par lot.',
    find: (ctx) => matchesInLoops(ctx, new RegExp(String.raw`\bawait\b(?!\s*${NETWORK_CALL})`, 'g'), SEQUENTIAL_LOOPS),
  },
  {
    id: 'select-all',
    family: 'donnees',
    impact: 'medium',
    hint: 'Requête sans projection ni limite. Sélectionner les colonnes utiles et paginer (limit/offset ou curseur).',
    find: ({ code }) => indexesOf(code, /\bselect\s+\*\s+from\b|\.select\s*\(\s*\)(?![^;]*\.limit\s*\()/gi),
  },
  {
    id: 'string-concat-in-loop',
    family: 'cpu-memoire',
    impact: 'medium',
    hint: 'Concaténation de chaîne dans une boucle : une nouvelle chaîne à chaque tour. Remplir un tableau puis join(), ou écrire dans un flux pour un export.',
    find: (ctx) => matchesInLoops(ctx, /[\w$.\]]+\s*\+=[^;\n]*[`'"]/g),
  },
  {
    id: 'regex-in-loop',
    family: 'cpu-memoire',
    impact: 'low',
    hint: 'new RegExp recompilée à chaque itération. La construire une fois avant la boucle.',
    find: (ctx) => matchesInLoops(ctx, /\bnew RegExp\s*\(/g),
  },
  {
    id: 'json-deep-copy',
    family: 'cpu-memoire',
    impact: 'low',
    hint: 'Copie profonde par JSON.parse(JSON.stringify()). Utiliser structuredClone, ou éviter la copie.',
    find: ({ masked }) => indexesOf(masked, /JSON\.parse\s*\(\s*JSON\.stringify\s*\(/g),
  },
  {
    id: 'sync-fs',
    family: 'reseau',
    impact: 'low',
    hint: "Lecture/écriture disque synchrone : bloque le serveur pendant l'I/O. Lire une fois au démarrage ou passer par fs/promises.",
    find: ({ masked }) => indexesOf(masked, /\b(?:readFileSync|writeFileSync|appendFileSync)\s*\(/g),
  },
  {
    id: 'effect-without-deps',
    family: 'front',
    impact: 'medium',
    hint: "useEffect sans tableau de dépendances : il s'exécute après chaque rendu. Préciser les dépendances.",
    find: ({ masked }) =>
      indexesOf(masked, /\buseEffect\s*\(/g).filter(
        (index) => countTopLevelCommas(masked, masked.indexOf('(', index)) === 0,
      ),
  },
  {
    id: 'listener-without-cleanup',
    family: 'front',
    impact: 'medium',
    hint: "setInterval ou addEventListener sans nettoyage : le timer ou l'écouteur survit au composant. Retourner une fonction de nettoyage dans useEffect.",
    find: ({ masked }) => [
      ...(masked.includes('clearInterval(') ? [] : indexesOf(masked, /\bsetInterval\s*\(/g)),
      ...(/removeEventListener\s*\(|\bsignal\b|\bonce\s*:/.test(masked)
        ? []
        : indexesOf(masked, /\.addEventListener\s*\(/g)),
    ],
  },
  {
    id: 'raw-img',
    family: 'front',
    impact: 'low',
    hint: "Balise <img> : image servie telle quelle. Utiliser next/image (redimensionnement, formats modernes, lazy loading).",
    find: ({ masked, isJsx }) => (isJsx ? indexesOf(masked, /<img\b/g) : []),
  },
  {
    id: 'heavy-import',
    family: 'front',
    impact: 'medium',
    hint: "Bibliothèque lourde importée en entier. Préférer l'API native (Intl, Array, Date) ou un import ciblé.",
    find: ({ code }) =>
      indexesOf(code, /\bimport\s[^;'"]*?\bfrom\s*['"](?:lodash|moment)['"]|\brequire\s*\(\s*['"](?:lodash|moment)['"]\s*\)/g),
  },
];

export function scanSource(source, file = 'inline.ts') {
  const masked = maskSource(source);
  const ctx = {
    source,
    masked,
    code: maskSource(source, { keepStrings: true }),
    loops: findLoopBodies(masked),
    isClient: CLIENT_DIRECTIVE.test(source),
    isJsx: /\.[jt]sx$/.test(file),
  };
  const lines = source.split('\n');
  const seen = new Set();
  const findings = [];
  for (const rule of RULES) {
    for (const index of rule.find(ctx)) {
      const line = masked.slice(0, index).split('\n').length;
      const key = `${rule.id}:${line}`;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({
        rule: rule.id,
        family: rule.family,
        impact: rule.impact,
        file,
        line,
        code: lines[line - 1].trim().slice(0, 160),
        hint: rule.hint,
      });
    }
  }
  return findings;
}

function collectFiles(path) {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) {
    return EXTENSIONS.has(extname(path)) && !TEST_FILE.test(path) ? [path] : [];
  }
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => !(entry.isDirectory() && IGNORED_DIRS.has(entry.name)))
    .flatMap((entry) => collectFiles(join(path, entry.name)));
}

function summarize(findings) {
  const summary = { total: findings.length, high: 0, medium: 0, low: 0, byRule: {} };
  for (const { impact, rule } of findings) {
    summary[impact]++;
    summary.byRule[rule] = (summary.byRule[rule] ?? 0) + 1;
  }
  return summary;
}

export function scanPaths(roots, cwd = process.cwd()) {
  const files = roots.flatMap((root) => collectFiles(resolve(cwd, root)));
  const findings = files
    .flatMap((path) => scanSource(readFileSync(path, 'utf8'), relative(cwd, path).split(sep).join('/')))
    .sort(
      (a, b) =>
        IMPACT_ORDER[a.impact] - IMPACT_ORDER[b.impact] || a.file.localeCompare(b.file) || a.line - b.line,
    );
  return { roots, filesScanned: files.length, summary: summarize(findings), findings };
}

export function parseArgs(argv) {
  const outIndex = argv.indexOf('--out');
  const out = outIndex === -1 ? null : (argv[outIndex + 1] ?? null);
  const rest = outIndex === -1 ? argv : [...argv.slice(0, outIndex), ...argv.slice(outIndex + 2)];
  return { roots: rest.length > 0 ? rest : ['src'], out };
}

function main(argv) {
  const { roots, out } = parseArgs(argv);
  for (const root of roots.filter((r) => !existsSync(r))) {
    process.stderr.write(`greenskill: chemin introuvable, ignoré : ${root}\n`);
  }
  const report = { scannedAt: new Date().toISOString(), ...scanPaths(roots) };
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (!out) {
    process.stdout.write(json);
    return;
  }
  writeFileSync(out, json);
  const { total, high, medium, low } = report.summary;
  process.stderr.write(
    `greenskill: ${report.filesScanned} fichiers, ${total} pistes (${high} fortes, ${medium} moyennes, ${low} faibles) -> ${out}\n`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
