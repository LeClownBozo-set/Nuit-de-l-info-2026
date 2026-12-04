import type { Metadata, Viewport } from 'next';
import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import Link from 'next/link';
import { Shoreline } from '@/components/ocean';
import { SiteNav } from '@/components/SiteNav';
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from '@/lib/site';
import './globals.css';

const heading = Archivo({ variable: '--font-heading', subsets: ['latin'], axes: ['wdth'] });
const data = IBM_Plex_Mono({ variable: '--font-data', subsets: ['latin'], weight: ['400', '500', '600', '700'] });
const text = IBM_Plex_Sans({ variable: '--font-text', subsets: ['latin'], weight: ['400', '500', '600', '700'] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE_NAME} · Surfrider`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    siteName: SITE_NAME,
    title: `${SITE_NAME} · Surfrider`,
    description: SITE_DESCRIPTION,
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f3ee' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1417' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr" className={`${heading.variable} ${data.variable} ${text.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-[var(--background)] focus:p-2"
        >
          Aller au contenu
        </a>
        <header className="site-header sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--background)]">
          <nav
            aria-label="Navigation principale"
            className="mx-auto flex max-w-6xl flex-wrap items-end gap-x-8 px-4 pt-3 sm:flex-nowrap"
          >
            <Link href="/" className="flex items-baseline gap-2 pb-3">
              <span className="font-head text-xl font-bold [font-stretch:87.5%]">Line-up</span>
              <span className="text-xs text-[var(--mute)]">avec Surfrider</span>
            </Link>
            <SiteNav />
          </nav>
        </header>
        <main id="contenu" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="mt-12">
          <Shoreline flip />
          <div className="ocean">
            <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 pt-4 pb-8 text-xs text-[var(--mute)]">
              <p>Line-up, Nuit de l&apos;Info 2026, équipe Epi&amp;CoAuthoredByClodeOpus5.5.</p>
              <p>Données transmises à Surfrider Foundation Europe. Prévisions Open-Meteo.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
