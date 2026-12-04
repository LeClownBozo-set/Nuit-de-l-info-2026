import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAiClient } from '@/lib/ai';
import { CASINO_CARDS, type CardCategory } from '@/lib/casino/cards';
import { clearConditionsCache } from '@/lib/conditions';
import { MOCK_SPOTS } from '@/lib/mocks';
import { CardArt } from './CardArt';
import { CardItem } from './CardItem';
import { CollectionClient } from './CollectionClient';
import { SpotOdds } from './SpotOdds';

const noop = () => {};
const card = CASINO_CARDS.find((c) => c.rarity === 'legendaire') ?? CASINO_CARDS[0];

describe('cartes à collectionner', () => {
  it('affiche un emplacement vide tant que la carte n’est pas obtenue', () => {
    const html = renderToStaticMarkup(<CardItem card={card} ownedCount={0} flipped={false} onFlip={noop} />);
    expect(html).toContain('carte pas encore obtenue');
    expect(html).not.toContain(card.fact);
  });

  it('montre le recto, les pastilles et le fait sourcé d’une carte de l’album', () => {
    const html = renderToStaticMarkup(<CardItem card={card} ownedCount={2} flipped={false} onFlip={noop} isNew />);
    expect(html).toContain(card.title);
    expect(html).toContain('Nouvelle');
    expect(html).toContain('×2');
    expect(html).toContain(`Source : ${card.source}`);
    expect(html).toContain('retourner pour lire le fait sourcé');
  });

  it('annonce l’action inverse une fois la carte retournée', () => {
    const html = renderToStaticMarkup(<CardItem card={card} ownedCount={1} flipped onFlip={noop} />);
    expect(html).toContain('voir le recto');
    expect(html).toContain('aria-pressed="true"');
  });

  it('cache le recto sous le dos Line-up dans un paquet', () => {
    const html = renderToStaticMarkup(
      <CardItem card={card} ownedCount={0} flipped={false} onFlip={noop} boosterUnrevealed inBooster />,
    );
    expect(html).toContain('Carte face cachée');
    expect(html).toContain('avec Surfrider');
  });

  it.each<CardCategory>(['spot', 'espece', 'pollution'])('dessine une illustration pour la catégorie %s', (category) => {
    expect(renderToStaticMarkup(<CardArt category={category} />)).toContain('<svg');
  });
});

describe('casino intégré au parcours', () => {
  /** Hors ligne et sans clé Gemini : conditions de repli et croupier sans IA. */
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('hors ligne'))));
    setAiClient(null);
    clearConditionsCache();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    setAiClient(undefined);
  });

  it('affiche les cotes d’un spot commentées par le croupier, même sans IA', async () => {
    const element = await SpotOdds({ spotId: 'lacanau-nord' });
    const html = renderToStaticMarkup(element);
    expect(html).toMatch(/jeton/i);
  });

  it('ne rend rien pour un spot inconnu', async () => {
    expect(await SpotOdds({ spotId: 'nulle-part' })).toBeNull();
  });

  it('affiche la collection avec la roulette du jour', () => {
    const html = renderToStaticMarkup(<CollectionClient spots={MOCK_SPOTS} todayKey="2026-12-04" />);
    expect(html).toMatch(/roulette/i);
  });
});
