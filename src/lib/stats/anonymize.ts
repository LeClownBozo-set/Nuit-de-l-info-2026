/**
 * Pseudonyme stable d'un waterman : le panneau de vérification montre qui a contribué
 * sans exposer de nom (RGPD). Même nom → même pseudonyme, insensible à la casse et aux espaces.
 */
export function anonymizeWaterman(name: string): string {
  let hash = 0;
  for (const ch of name.trim().toLocaleLowerCase('fr')) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  return `Waterman #${hash.toString(36).toUpperCase().padStart(4, '0').slice(-4)}`;
}
