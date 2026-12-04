'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/', label: 'Spots', match: (p: string) => p === '/' || p.startsWith('/spots') },
  { href: '/session/new', label: 'Fiche de session', match: (p: string) => p.startsWith('/session') },
  { href: '/dashboard', label: 'Données', match: (p: string) => p.startsWith('/dashboard') },
  { href: '/collection', label: 'Collection', match: (p: string) => p.startsWith('/collection') },
  { href: '/equipement', label: 'Équipement', match: (p: string) => p.startsWith('/equipement') },
];

/** Navigation principale : la page en cours est soulignée et annoncée aux lecteurs d'écran. */
export function SiteNav() {
  const pathname = usePathname();
  return (
    <ul className="-mb-px flex gap-x-5 overflow-x-auto text-sm">
      {NAV.map((item) => {
        const current = item.match(pathname);
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={current ? 'page' : undefined}
              className={`block border-b-2 py-3 ${
                current
                  ? 'border-[var(--sea)] font-semibold text-[var(--foreground)]'
                  : 'border-transparent text-[var(--mute)] hover:text-[var(--foreground)]'
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
