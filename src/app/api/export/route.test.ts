import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '@/lib/data/store';
import { GET } from './route';

const call = (query: string) => GET(new NextRequest(`http://localhost/api/export?${query}`));

describe('GET /api/export', () => {
  beforeEach(() => {
    resetStore();
  });

  it('exporte en CSV par défaut, en pièce jointe', async () => {
    const res = await call('');
    expect(res.headers.get('content-type')).toContain('text/csv');
    expect(res.headers.get('content-disposition')).toMatch(/attachment; filename="surfrider-sessions-\d{4}-\d{2}-\d{2}\.csv"/);
    const lines = (await res.text()).trim().split('\r\n');
    expect(lines[0]).toContain('id;ville;spot;waterman');
    expect(lines).toHaveLength(61);
  });

  it('exporte en JSON en respectant les filtres', async () => {
    const res = await call('format=json&city=Lacanau&practice=surf');
    const body = await res.json();
    expect(body.filter).toEqual({ city: 'Lacanau', practice: 'surf' });
    expect(body.sessions.length).toBeGreaterThan(0);
    expect(body.sessions.every((s: { city: string; practice: string }) => s.city === 'Lacanau' && s.practice === 'surf')).toBe(true);
  });

  it('refuse un format inconnu', async () => {
    const res = await call('format=xlsx');
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('format=csv');
  });
});
