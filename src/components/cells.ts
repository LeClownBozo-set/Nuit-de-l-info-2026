import type { CellLevel, CellTone } from '@/lib/conditions';

/** Couleurs des cases du bulletin, partagées par le tableau des spots et le classement qualité. */
export const LEVEL_CLASSES: Record<CellLevel, string> = {
  1: 'bg-[var(--s1)] text-[var(--s1-ink)]',
  2: 'bg-[var(--s2)] text-[var(--s2-ink)]',
  3: 'bg-[var(--s3)] text-[var(--s3-ink)]',
  4: 'bg-[var(--s4)] text-[var(--s4-ink)]',
  5: 'bg-[var(--s5)] text-[var(--s5-ink)]',
};

export const TONE_CLASSES: Record<CellTone, string> = {
  good: 'bg-[var(--cell-good)] text-[var(--cell-ink)]',
  warn: 'bg-[var(--cell-warn)] text-[var(--cell-ink)]',
  bad: 'bg-[var(--cell-bad)] text-[var(--cell-ink)]',
  none: 'bg-[var(--foam)] text-[var(--mute)]',
};
