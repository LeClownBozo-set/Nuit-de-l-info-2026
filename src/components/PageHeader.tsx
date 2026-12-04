import Link from 'next/link';
import type { ReactNode } from 'react';
import { OceanBand } from '@/components/ocean';

interface PageHeaderProps {
  /** Petite ligne au-dessus du titre, en police mono (rubrique, date…). */
  kicker?: ReactNode;
  /** Lien de retour affiché avant le kicker, comme un fil d'Ariane. */
  back?: { href: string; label: string };
  title: ReactNode;
  /** Texte d'introduction sous le titre. */
  children?: ReactNode;
  /** Boutons alignés à droite du titre sur grand écran, dessous sur mobile. */
  actions?: ReactNode;
}

/** En-tête commun des pages : bandeau d'eau profonde, rubrique, titre, introduction et actions. */
export function PageHeader({ kicker, back, title, children, actions }: Readonly<PageHeaderProps>) {
  return (
    <OceanBand>
      <header>
        {(back || kicker) && (
          <p className="font-display text-xs tracking-wide text-[var(--mute)] uppercase">
            {back && (
              <>
                <Link href={back.href} className="text-[var(--sea)] hover:underline">
                  {back.label}
                </Link>
                {kicker && ' / '}
              </>
            )}
            {kicker}
          </p>
        )}
        <div className="mt-3 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
            {children && <div className="mt-2 max-w-2xl text-[var(--mute)]">{children}</div>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>
      </header>
    </OceanBand>
  );
}

/** Classes des boutons d'en-tête : action principale (corail) et secondaire (contour). */
export const HEADER_PRIMARY =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--coral)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] transition hover:opacity-90';
export const HEADER_SECONDARY =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-semibold transition hover:border-[var(--foreground)]';
