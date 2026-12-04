import type { CSSProperties } from 'react';

/** Réglages de confort de lecture de la fiche produit (niveau 3 du défi : accessibilité augmentée). */
export interface ReadingSettings {
  /** Lecture simplifiée (FALC) : phrases courtes, sections techniques masquées */
  easyRead: boolean;
  textScale: number;
  highContrast: boolean;
}

export const TEXT_SCALES = [1, 1.15, 1.3] as const;

export const DEFAULT_READING: ReadingSettings = { easyRead: false, textScale: 1, highContrast: false };

/** Relit les réglages enregistrés ; toute valeur inattendue revient au réglage par défaut. */
export function parseReading(raw: string | null): ReadingSettings {
  if (!raw) return DEFAULT_READING;
  try {
    const value: Partial<Record<keyof ReadingSettings, unknown>> = JSON.parse(raw);
    return {
      easyRead: value.easyRead === true,
      textScale: TEXT_SCALES.find((scale) => scale === value.textScale) ?? 1,
      highContrast: value.highContrast === true,
    };
  } catch {
    return DEFAULT_READING;
  }
}

export function stepTextScale(current: number, direction: 1 | -1): number {
  const index = Math.max(0, TEXT_SCALES.findIndex((scale) => scale === current));
  const next = Math.min(TEXT_SCALES.length - 1, Math.max(0, index + direction));
  return TEXT_SCALES[next];
}

/** Contraste élevé : noir sur blanc, bordures pleines, quel que soit le thème du système. */
const HIGH_CONTRAST = {
  '--background': '#ffffff',
  '--foreground': '#000000',
  '--mute': '#000000',
  '--line': '#000000',
  '--foam': '#ffffff',
  '--sea': '#00307a',
  '--warn': '#000000',
};

export function readingStyle(settings: ReadingSettings): CSSProperties {
  return {
    ...(settings.highContrast ? HIGH_CONTRAST : {}),
    ...(settings.textScale === 1 ? {} : { zoom: settings.textScale }),
  };
}

/** Longueur maximale d'un morceau lu d'une traite : certains navigateurs coupent les énoncés trop longs. */
export const SPEECH_CHUNK_MAX = 220;

/**
 * Découpe le texte de la fiche en morceaux à lire (synthèse audio, niveau 3) :
 * une phrase ou une ligne par morceau, et les phrases trop longues coupées entre deux mots.
 */
export function speechChunks(text: string, max = SPEECH_CHUNK_MAX): string[] {
  const sentences = text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.replaceAll(/\s+/g, ' ').trim())
    .filter((s) => s.length > 0);
  return sentences.flatMap((sentence) => {
    const chunks: string[] = [];
    let current = '';
    for (const word of sentence.split(' ')) {
      if (current && current.length + word.length + 1 > max) {
        chunks.push(current);
        current = word;
      } else {
        current = current ? `${current} ${word}` : word;
      }
    }
    return [...chunks, current];
  });
}

/** Ce dont la lecture à voix haute a besoin du navigateur : arrêter, et lire un morceau. */
export interface SpeechPort {
  cancel: () => void;
  speak: (chunk: string, onEnd?: () => void) => void;
}

/** Lit le texte morceau par morceau ; onDone est appelé à la fin du dernier. Renvoie false s'il n'y a rien à lire. */
export function readAloud(port: SpeechPort, text: string, onDone: () => void): boolean {
  port.cancel();
  const chunks = speechChunks(text);
  chunks.forEach((chunk, i) => port.speak(chunk, i === chunks.length - 1 ? onDone : undefined));
  return chunks.length > 0;
}
