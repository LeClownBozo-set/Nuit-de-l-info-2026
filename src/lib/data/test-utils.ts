import type { AuditDecision, SurfSession } from '../types';
import type { Row, SqlClient } from './postgres';

/** Outils de test partagés par les suites de src/lib/data (aucun accès réseau). */

const COMPARE: Record<string, (a: string, b: string) => boolean> = {
  '=': (a, b) => a === b,
  '>=': (a, b) => a >= b,
  '<=': (a, b) => a <= b,
};

/**
 * Faux client SQL en mémoire : comprend juste les requêtes émises par postgres.ts
 * (CREATE, COUNT, INSERT multi-lignes, SELECT avec WHERE « col op $n » et ORDER BY … DESC).
 */
export function createFakeSql(): SqlClient & { tables: Map<string, Row[]>; log: string[] } {
  const tables = new Map<string, Row[]>();
  const log: string[] = [];
  const table = (name: string): Row[] => {
    if (!tables.has(name)) tables.set(name, []);
    return tables.get(name) as Row[];
  };

  function insert(text: string, params: unknown[]): Row[] {
    const [, name, cols] = /INSERT INTO (\w+) \(([^)]+)\)/.exec(text) ?? [];
    const columns = cols.split(', ');
    const rows = table(name);
    for (let i = 0; i < params.length; i += columns.length) {
      const row = Object.fromEntries(columns.map((c, j) => [c, params[i + j]]));
      if (!rows.some((r) => r.id === row.id)) rows.push(row);
    }
    return [];
  }

  function parseWhereConditions(text: string): [string, string, number][] {
    const wherePart = text.split(' WHERE ')[1]?.split(' ORDER BY ')[0];
    if (!wherePart) return [];
    return wherePart.split(' AND ').map((clause) => {
      const [col, op, placeholder] = clause.trim().split(' ');
      return [col, op, Number(placeholder.slice(1))];
    });
  }

  function parseOrderColumns(text: string): string[] {
    const orderPart = text.split(' ORDER BY ')[1];
    if (!orderPart) return [];
    return orderPart.split(',').map((part) => part.trim().split(' ')[0]);
  }

  function select(text: string, params: unknown[]): Row[] {
    const name = text.split(' FROM ')[1]?.split(' ')[0] ?? '';
    const conditions = parseWhereConditions(text);
    const keep = (row: Row) =>
      conditions.every(([col, op, n]) => {
        const [a, b] = [String(row[col]), String(params[n - 1])];
        return COMPARE[op](a, b);
      });
    const order = parseOrderColumns(text);
    const compare = (x: Row, y: Row) => {
      for (const col of order) {
        const diff = String(y[col]).localeCompare(String(x[col]));
        if (diff) return diff;
      }
      return 0;
    };
    return table(name).filter(keep).sort(compare);
  }

  return {
    tables,
    log,
    async query(text, params = []) {
      log.push(text);
      if (text.startsWith('CREATE')) return [];
      if (text.startsWith('SELECT COUNT')) return [{ count: table('sessions').length }];
      if (text.startsWith('INSERT')) return insert(text, params);
      return select(text, params);
    },
  };
}

export function makeSession(over: Partial<SurfSession> = {}): SurfSession {
  return {
    id: 's-1',
    spotId: 'hossegor-la-graviere',
    waterman: 'Test',
    practice: 'surf',
    date: '2026-12-03',
    startTime: '10:00',
    endTime: '11:30',
    durationMin: 90,
    crowd: { bathers: 20, practitioners: 12, fishingBoats: 2, leisureBoats: 0, sailBoats: 1 },
    products: ['creme-solaire'],
    waste: [{ type: 'plastique', count: 3 }],
    symptoms: ['otite'],
    source: 'form',
    createdAt: '2026-12-03T12:00:00.000Z',
    ...over,
  };
}

export function makeDecision(over: Partial<AuditDecision> = {}): AuditDecision {
  return {
    id: 'd-1',
    spotId: 'hossegor-la-graviere',
    anomaly: 'duplicate',
    sessionIds: ['a', 'b'],
    choice: 'accept',
    reason: 'doublon',
    at: '2026-12-03T12:00:00.000Z',
    ...over,
  };
}
