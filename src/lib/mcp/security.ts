import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Sécurité du serveur MCP (périmètre personne 5) :
 * - Auth Bearer à temps constant contre MCP_API_KEY (pour les écritures)
 * - Jetons de confirmation HMAC-SHA256 stateless liés au payload (flux en 2 temps)
 * - Limitation de débit en mémoire
 * - Assainissement anti-injection de prompt pour les champs texte libres
 */

export const CONFIRM_TOKEN_TTL_MS = 15 * 60 * 1000;
export const DEFAULT_RATE_LIMIT = 60;
export const DEFAULT_RATE_WINDOW_MS = 60 * 1000;

const MAX_USED_TOKENS = 500;
const MAX_RATE_BUCKETS = 1000;

interface TokenEnvelope {
  jti: string;
  hash: string;
  exp: number;
}

export type ConfirmTokenCheck =
  | { valid: true }
  | {
      valid: false;
      reason: 'missing_secret' | 'invalid_format' | 'invalid_signature' | 'expired' | 'payload_mismatch' | 'already_used';
      message: string;
    };

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

interface RateBucket {
  count: number;
  resetAtMs: number;
}

const usedTokens = new Map<string, number>();
const rateBuckets = new Map<string, RateBucket>();

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function sha256Buffer(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export function extractBearerToken(authorization: string | null): string | undefined {
  if (!authorization) return undefined;
  const parts = authorization.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || parts[1].length === 0) {
    return undefined;
  }
  return parts[1];
}

export function verifyMcpBearerToken(
  bearerToken: string | undefined,
  expectedKey = process.env.MCP_API_KEY,
): boolean {
  if (!expectedKey || !bearerToken) return false;
  return timingSafeEqual(sha256Buffer(bearerToken), sha256Buffer(expectedKey));
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return Object.fromEntries(entries.map(([k, v]) => [k, canonicalize(v)]));
  }
  return value;
}

export function canonicalPayloadHash(payload: unknown): string {
  return sha256Hex(JSON.stringify(canonicalize(payload)));
}

function signBody(encodedBody: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedBody).digest('base64url');
}

function pruneUsedTokens(nowMs: number): void {
  for (const [jti, exp] of usedTokens.entries()) {
    if (exp <= nowMs) usedTokens.delete(jti);
  }
  while (usedTokens.size > MAX_USED_TOKENS) {
    const oldest = usedTokens.keys().next().value;
    if (!oldest) break;
    usedTokens.delete(oldest);
  }
}

export function createConfirmationToken(
  payload: unknown,
  secret = process.env.MCP_API_KEY,
  ttlMs = CONFIRM_TOKEN_TTL_MS,
  nowMs = Date.now(),
): string {
  if (!secret) {
    throw new Error('MCP_API_KEY manquante pour signer le jeton de confirmation.');
  }
  const envelope: TokenEnvelope = {
    jti: randomBytes(12).toString('hex'),
    hash: canonicalPayloadHash(payload),
    exp: nowMs + ttlMs,
  };
  const body = Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64url');
  const sig = signBody(body, secret);
  return `${body}.${sig}`;
}

function parseEnvelope(body: string): TokenEnvelope | null {
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<TokenEnvelope>;
    if (
      typeof parsed.jti !== 'string' ||
      parsed.jti.length === 0 ||
      typeof parsed.hash !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    return { jti: parsed.jti, hash: parsed.hash, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function verifyAndConsumeConfirmationToken(
  token: string,
  payload: unknown,
  secret = process.env.MCP_API_KEY,
  nowMs = Date.now(),
): ConfirmTokenCheck {
  if (!secret) {
    return { valid: false, reason: 'missing_secret', message: 'Configuration serveur MCP incomplète.' };
  }
  const parts = token.trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: 'invalid_format', message: 'Jeton de confirmation invalide.' };
  }
  const [body, sig] = parts;
  const expectedSig = signBody(body, secret);
  if (!timingSafeEqual(sha256Buffer(sig), sha256Buffer(expectedSig))) {
    return { valid: false, reason: 'invalid_signature', message: 'Signature du jeton de confirmation invalide.' };
  }
  const envelope = parseEnvelope(body);
  if (!envelope) {
    return { valid: false, reason: 'invalid_format', message: 'Contenu du jeton de confirmation invalide.' };
  }
  if (envelope.exp <= nowMs) {
    return { valid: false, reason: 'expired', message: 'Le jeton de confirmation a expiré. Relancez un aperçu.' };
  }
  if (envelope.hash !== canonicalPayloadHash(payload)) {
    return {
      valid: false,
      reason: 'payload_mismatch',
      message: 'Les données ont changé depuis l’aperçu. Relancez la préparation sans confirm=true.',
    };
  }
  pruneUsedTokens(nowMs);
  if (usedTokens.has(envelope.jti)) {
    return { valid: false, reason: 'already_used', message: 'Ce jeton de confirmation a déjà été utilisé.' };
  }
  usedTokens.set(envelope.jti, envelope.exp);
  return { valid: true };
}

export function resetMcpSecurityStateForTests(): void {
  usedTokens.clear();
  rateBuckets.clear();
}

export function getRateLimitClientKey(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const firstHop = forwarded?.split(',')[0]?.trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  const raw = firstHop || realIp || 'anonymous';
  return sha256Hex(raw).slice(0, 16);
}

export function checkRateLimit(
  clientKey: string,
  nowMs = Date.now(),
  limit = DEFAULT_RATE_LIMIT,
  windowMs = DEFAULT_RATE_WINDOW_MS,
): RateLimitResult {
  const current = rateBuckets.get(clientKey);
  if (!current || current.resetAtMs <= nowMs) {
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldest = rateBuckets.keys().next().value;
      if (oldest) rateBuckets.delete(oldest);
    }
    const resetAtMs = nowMs + windowMs;
    rateBuckets.set(clientKey, { count: 1, resetAtMs });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAtMs };
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0, resetAtMs: current.resetAtMs };
  }
  current.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - current.count), resetAtMs: current.resetAtMs };
}

/**
 * Neutralise les champs texte libres saisis par les utilisateurs (notes, noms) :
 * supprime les caractères de contrôle, les balises/délimiteurs de prompt et tronque.
 */
export function sanitizeUntrustedText(raw: string, maxLength = 180): string {
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function formatUntrustedData(label: string, raw: string | undefined, maxLength = 180): string | undefined {
  if (!raw) return undefined;
  const safe = sanitizeUntrustedText(raw, maxLength);
  if (!safe) return undefined;
  return `[Donnée utilisateur (${label}) : "${safe}"]`;
}
