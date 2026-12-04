import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import NotFound from '@/app/not-found';
import { HEADER_SECONDARY, PageHeader } from './PageHeader';
import { SiteNav } from './SiteNav';

vi.mock('next/navigation', () => ({ usePathname: () => '/dashboard/qualite/lacanau-nord' }));

describe('navigation principale', () => {
  it('signale la rubrique en cours aux lecteurs d’écran', () => {
    const html = renderToStaticMarkup(<SiteNav />);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="page"[^>]*>Données</);
    expect(html).toContain('Fiche de session');
  });
});

describe('en-tête de page', () => {
  it('affiche le retour, la rubrique, le titre et les actions', () => {
    const html = renderToStaticMarkup(
      <PageHeader
        back={{ href: '/dashboard', label: 'Données' }}
        kicker="Preuve"
        title="Qualité de l’eau"
        actions={<a className={HEADER_SECONDARY}>Exporter</a>}
      >
        Introduction
      </PageHeader>,
    );
    expect(html).toContain('href="/dashboard"');
    expect(html).toContain(' / ');
    expect(html).toContain('Qualité de l’eau');
    expect(html).toContain('Exporter');
  });

  it('se contente du titre quand il n’y a rien d’autre', () => {
    const html = renderToStaticMarkup(<PageHeader title="Collection" />);
    expect(html).toContain('Collection');
    expect(html).not.toContain(' / ');
  });
});

describe('page 404', () => {
  it('garde le thème du casino et renvoie vers les spots, la fiche et la collection', () => {
    const html = renderToStaticMarkup(<NotFound />);
    expect(html).toContain('Rien ne va plus');
    for (const href of ['/', '/session/new', '/collection']) expect(html).toContain(`href="${href}"`);
  });
});
