import { neon } from '@neondatabase/serverless';
import { generateMockSessions } from '../mocks/sessions';
import type { AuditDecision, SessionFilter, SurfSession } from '../types';
import type { Repository } from './repository';

export type Row = Record<string, unknown>;

/** Sous-ensemble du client SQL utilisé : requêtes paramétrées uniquement. */
export interface SqlClient {
  query(text: string, params?: unknown[]): Promise<Row[]>;
}

/** Client HTTP Neon : une requête = un appel HTTP, adapté au serverless. */
export function neonClient(url: string): SqlClient {
  const sql = neon(url);
  return { query: async (text, params) => (await sql.query(text, params)) as Row[] };
}

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    spot_id TEXT NOT NULL,
    waterman TEXT NOT NULL,
    practice TEXT NOT NULL,
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    crowd JSONB NOT NULL,
    products JSONB NOT NULL,
    waste JSONB NOT NULL,
    symptoms JSONB NOT NULL,
    notes TEXT,
    source TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS sessions_spot_date_idx ON sessions (spot_id, date)',
  `CREATE TABLE IF NOT EXISTS audit_decisions (
    id TEXT PRIMARY KEY,
    spot_id TEXT NOT NULL,
    anomaly TEXT NOT NULL,
    session_ids JSONB NOT NULL,
    choice TEXT NOT NULL,
    reason TEXT NOT NULL,
    at TEXT NOT NULL
  )`,
];

const SESSION_COLUMNS = [
  'id',
  'spot_id',
  'waterman',
  'practice',
  'date',
  'start_time',
  'end_time',
  'duration_min',
  'crowd',
  'products',
  'waste',
  'symptoms',
  'notes',
  'source',
  'created_at',
] as const;
const DECISION_COLUMNS = ['id', 'spot_id', 'anomaly', 'session_ids', 'choice', 'reason', 'at'] as const;
const JSON_COLUMNS = new Set(['crowd', 'products', 'waste', 'symptoms', 'session_ids']);

function sessionValues(s: SurfSession): unknown[] {
  return [
    s.id,
    s.spotId,
    s.waterman,
    s.practice,
    s.date,
    s.startTime,
    s.endTime,
    s.durationMin,
    JSON.stringify(s.crowd),
    JSON.stringify(s.products),
    JSON.stringify(s.waste),
    JSON.stringify(s.symptoms),
    s.notes ?? null,
    s.source,
    s.createdAt,
  ];
}

/** Placeholders « ($1, $2::jsonb, …) » pour une ligne commençant au paramètre `offset + 1`. */
function placeholders(columns: readonly string[], offset: number): string {
  const cells = columns.map((c, i) => `$${offset + i + 1}${JSON_COLUMNS.has(c) ? '::jsonb' : ''}`);
  return `(${cells.join(', ')})`;
}

/** INSERT multi-lignes paramétré ; ignore les id déjà présents. */
export function buildSessionInsert(sessions: SurfSession[]): { text: string; params: unknown[] } {
  const rows = sessions.map((_, i) => placeholders(SESSION_COLUMNS, i * SESSION_COLUMNS.length));
  return {
    text: `INSERT INTO sessions (${SESSION_COLUMNS.join(', ')}) VALUES ${rows.join(', ')} ON CONFLICT (id) DO NOTHING`,
    params: sessions.flatMap(sessionValues),
  };
}

/** SELECT des sessions ; spot, pratique et période sont filtrés en SQL. */
export function buildSessionSelect(filter: SessionFilter = {}): { text: string; params: unknown[] } {
  const clauses: [string, string, string | undefined][] = [
    ['spot_id', '=', filter.spotId],
    ['practice', '=', filter.practice],
    ['date', '>=', filter.from],
    ['date', '<=', filter.to],
  ];
  const params: unknown[] = [];
  const where: string[] = [];
  for (const [column, op, value] of clauses) {
    if (value === undefined) continue;
    params.push(value);
    where.push(`${column} ${op} $${params.length}`);
  }
  const whereSql = where.length ? ` WHERE ${where.join(' AND ')}` : '';
  return { text: `SELECT ${SESSION_COLUMNS.join(', ')} FROM sessions${whereSql} ORDER BY created_at DESC, id DESC`, params };
}

function json<T>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

export function rowToSession(row: Row): SurfSession {
  const session: SurfSession = {
    id: String(row.id),
    spotId: String(row.spot_id),
    waterman: String(row.waterman),
    practice: row.practice as SurfSession['practice'],
    date: String(row.date),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    durationMin: Number(row.duration_min),
    crowd: json(row.crowd),
    products: json(row.products),
    waste: json(row.waste),
    symptoms: json(row.symptoms),
    source: row.source as SurfSession['source'],
    createdAt: String(row.created_at),
  };
  if (row.notes !== null && row.notes !== undefined) session.notes = String(row.notes);
  return session;
}

export function rowToDecision(row: Row): AuditDecision {
  return {
    id: String(row.id),
    spotId: String(row.spot_id),
    anomaly: row.anomaly as AuditDecision['anomaly'],
    sessionIds: json(row.session_ids),
    choice: row.choice as AuditDecision['choice'],
    reason: String(row.reason),
    at: String(row.at),
  };
}

async function initialize(sql: SqlClient, seed: () => SurfSession[]): Promise<void> {
  for (const statement of SCHEMA) await sql.query(statement);
  const [{ count }] = await sql.query('SELECT COUNT(*)::int AS count FROM sessions');
  const mocks = Number(count) === 0 ? seed() : [];
  if (mocks.length) {
    const insert = buildSessionInsert(mocks);
    await sql.query(insert.text, insert.params);
  }
}

/**
 * Dépôt Postgres. Les tables sont créées au premier appel (idempotent),
 * puis amorcées avec les sessions de démo si elles sont vides.
 */
export function createPostgresRepository(sql: SqlClient, seed = () => generateMockSessions()): Repository {
  let ready: Promise<void> | undefined;
  const init = (): Promise<void> => {
    ready ??= initialize(sql, seed).catch((error: unknown) => {
      ready = undefined;
      throw error;
    });
    return ready;
  };

  return {
    async listSessions(filter) {
      await init();
      const select = buildSessionSelect(filter);
      return (await sql.query(select.text, select.params)).map(rowToSession);
    },
    async insertSession(session) {
      await init();
      const insert = buildSessionInsert([session]);
      await sql.query(insert.text, insert.params);
    },
    async listDecisions(spotId) {
      await init();
      const where = spotId ? ' WHERE spot_id = $1' : '';
      const rows = await sql.query(
        `SELECT ${DECISION_COLUMNS.join(', ')} FROM audit_decisions${where} ORDER BY at DESC, id DESC`,
        spotId ? [spotId] : [],
      );
      return rows.map(rowToDecision);
    },
    async insertDecision(d) {
      await init();
      await sql.query(
        `INSERT INTO audit_decisions (${DECISION_COLUMNS.join(', ')}) VALUES ${placeholders(DECISION_COLUMNS, 0)}`,
        [d.id, d.spotId, d.anomaly, JSON.stringify(d.sessionIds), d.choice, d.reason, d.at],
      );
    },
  };
}
