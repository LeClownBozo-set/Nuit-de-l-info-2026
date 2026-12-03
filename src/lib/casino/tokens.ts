import type { SurfSession } from '../types';

export interface TokenAward {
  tokens: number;
  reasons: string[];
}

/** Jetons gagnés pour une fiche post-session (périmètre personne 6). Version socle : barème minimal. */
export function awardTokens(session: SurfSession): TokenAward {
  return { tokens: session.durationMin > 0 ? 10 : 0, reasons: ['Fiche envoyée'] };
}
