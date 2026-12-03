import { createHmac } from 'node:crypto';

/**
 * Pseudonyme stable d'un waterman : le panneau de vérification et l'export montrent qui a contribué
 * sans exposer de nom (RGPD). Même nom → même pseudonyme, insensible à la casse et aux espaces.
 *
 * Avec un sel secret (variable d'environnement PSEUDONYM_SALT, côté serveur uniquement), le pseudonyme
 * est un HMAC-SHA256 : impossible de retrouver le nom avec un dictionnaire de prénoms.
 * Sans sel (développement local), on retombe sur un hachage simple, stable mais réversible par dictionnaire.
 */

const ALIAS_LENGTH = 6;

function normalize(name: string): string {
  return name.trim().toLocaleLowerCase('fr');
}

function weakHash(value: string): string {
  let hash = 0;
  for (const ch of value) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  return hash.toString(36);
}

function keyedHash(value: string, salt: string): string {
  return BigInt(`0x${createHmac('sha256', salt).update(value).digest('hex').slice(0, 12)}`).toString(36);
}

export function anonymizeWaterman(name: string, salt = process.env.PSEUDONYM_SALT): string {
  const value = normalize(name);
  const hash = salt ? keyedHash(value, salt) : weakHash(value);
  return `Waterman #${hash.toUpperCase().padStart(ALIAS_LENGTH, '0').slice(-ALIAS_LENGTH)}`;
}
