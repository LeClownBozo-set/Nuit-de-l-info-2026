import type { Metadata, Viewport } from 'next';
import { Archivo, Inter } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const display = Archivo({ variable: '--font-display', subsets: ['latin'], weight: ['500', '800'] });
const text = Inter({ variable: '--font-text', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Line-up · Surfrider', template: '%s · Line-up' },
  description:
    "Line-up accompagne les surfeur·euse·s avant et après chaque session, et remonte des données utiles à Surfrider Foundation Europe pour une surveillance des eaux toute l'année.",
};

export const viewport: Viewport = { themeColor: '#0047ab', width: 'device-width', initialScale: 1 };

const NAV = [
  { href: '/', label: 'Spots' },
  { href: '/session/new', label: 'Débrief' },
  { href: '/collection', label: 'Collection' },
  { href: '/dashboard', label: 'Données Surfrider' },
  { href: '/equipement', label: 'Équipement' },
];

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr" className={`${display.variable} ${text.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:p-2 focus:bg-white">
          Aller au contenu
        </a>
        <header className="bg-[var(--sea)] text-white">
          <nav
            aria-label="Navigation principale"
            className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3"
          >
            <Link href="/" className="font-display text-xl font-extrabold tracking-tight">
              Line-up
            </Link>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:underline focus-visible:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="contenu" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          {children}
        </main>
        <footer className="border-t border-[var(--line)] px-4 py-4 text-center text-sm text-[var(--mute)]">
          Projet Nuit de l&apos;Info 2026, équipe Nuit du Goon. Données collectées pour Surfrider Foundation Europe.
        </footer>
      </body>
    </html>
  );
}
