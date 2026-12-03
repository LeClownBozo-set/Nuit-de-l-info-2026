import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getProduct } from '@/data/products';
import type { Conditions, Spot, SurfSession } from '@/lib/types';
import { loadSpotContext, spotParam, withSpot } from './spot-context';

const SPOT: Spot = { id: 'la-torche', name: 'La Torche', city: 'Plomeur', lat: 47.8, lon: -4.3 };

vi.mock('@/lib/data', () => ({
  getSpot: vi.fn(async (id: string) => (id === SPOT.id ? SPOT : undefined)),
  getConditions: vi.fn(async () => ({ seaTempC: 11 }) as Conditions),
  listSessions: vi.fn(async () => [{ products: ['creme-solaire'] }, { products: [] }] as SurfSession[]),
}));

const data = await import('@/lib/data');

function product(id: string) {
  const found = getProduct(id);
  if (!found) throw new Error(id);
  return found;
}

describe('spotParam et withSpot', () => {
  it('ne garde qu’un identifiant de spot simple', () => {
    expect(spotParam('la-torche')).toBe('la-torche');
    expect(spotParam('')).toBeUndefined();
    expect(spotParam(['a', 'b'])).toBeUndefined();
    expect(spotParam(undefined)).toBeUndefined();
  });

  it('ajoute le spot à l’URL quand il est connu', () => {
    expect(withSpot('/equipement', 'la torche')).toBe('/equipement?spot=la%20torche');
    expect(withSpot('/equipement', undefined)).toBe('/equipement');
  });
});

describe('loadSpotContext', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renvoie null sans spot ou pour un spot inconnu', async () => {
    expect(await loadSpotContext(product('chaussettes-rs-100'), undefined)).toBeNull();
    expect(await loadSpotContext(product('chaussettes-rs-100'), 'inconnu')).toBeNull();
  });

  it('conseille une épaisseur de combinaison selon l’eau du spot, sans lire les fiches', async () => {
    const context = await loadSpotContext(product('combinaison-surf-caoutchouc-naturel'), SPOT.id);
    expect(context?.thickness?.thickness?.label).toBe('5/4');
    expect(context?.sunscreenShare).toBeNull();
    expect(data.listSessions).not.toHaveBeenCalled();
  });

  it('calcule la part de crème solaire déclarée, sans appeler les conditions', async () => {
    const context = await loadSpotContext(product('creme-solaire-minerale-spf50'), SPOT.id);
    expect(context?.sunscreenShare).toEqual({ count: 1, total: 2, percent: 50 });
    expect(context?.thickness).toBeNull();
    expect(data.getConditions).not.toHaveBeenCalled();
  });

  it('ne charge rien de plus que le spot pour un article sans lien avec l’eau', async () => {
    const context = await loadSpotContext(product('velo-gravel-grvl-af'), SPOT.id);
    expect(context).toEqual({ spot: SPOT, thickness: null, sunscreenShare: null });
    expect(data.getConditions).not.toHaveBeenCalled();
    expect(data.listSessions).not.toHaveBeenCalled();
  });

  it('ne conseille rien si la température de l’eau manque', async () => {
    vi.mocked(data.getConditions).mockResolvedValueOnce({} as Conditions);
    const context = await loadSpotContext(product('combinaison-surf-caoutchouc-naturel'), SPOT.id);
    expect(context?.thickness).toBeNull();
  });
});
