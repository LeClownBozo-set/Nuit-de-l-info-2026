import {
  appendTransaction,
  getOrCreateWallet,
  readCasinoState,
  updateWallet,
  writeCasinoState,
  type CasinoStorageState,
  type StorageLike,
} from './storage';

export type CardCategory = 'spot' | 'espece' | 'pollution';
export type CardRarity = 'commune' | 'rare' | 'legendaire';

export interface CasinoCard {
  id: string;
  title: string;
  category: CardCategory;
  rarity: CardRarity;
  emoji: string;
  tagline: string;
  fact: string;
  source: string;
}

export const CATEGORY_LABELS: Record<CardCategory, string> = {
  spot: 'Spots',
  espece: 'Espèces marines',
  pollution: 'Alertes pollution',
};

export const RARITY_LABELS: Record<CardRarity, string> = {
  commune: 'Commune',
  rare: 'Rare',
  legendaire: 'Légendaire',
};

/**
 * Probabilités transparentes affichées avant chaque tirage de booster.
 */
export const RARITY_PROBABILITIES: Record<CardRarity, number> = {
  commune: 0.65,
  rare: 0.28,
  legendaire: 0.07,
};

export const BOOSTER_COST = 25;
export const BOOSTER_SIZE = 3;
export const CATEGORY_JACKPOT_BONUS = 50;
export const FULL_ALBUM_JACKPOT_BONUS = 150;
export const DUPLICATE_RECYCLE_TOKENS = 5;

export const CASINO_CARDS: readonly CasinoCard[] = [
  // --- SPOTS (6) ---
  {
    id: 'spot-cote-basques',
    title: 'Côte des Basques — Biarritz',
    category: 'spot',
    rarity: 'commune',
    emoji: '🌊',
    tagline: 'Berceau historique du surf européen',
    fact: 'Spot emblématique depuis 1957 : à marée haute, les vagues atteignent les falaises et exposent le secteur au ruissellement urbain après de fortes pluies.',
    source: 'Surfrider Foundation Europe — Observatoire Côte Basque',
  },
  {
    id: 'spot-estagnots',
    title: 'Les Estagnots — Seignosse',
    category: 'spot',
    rarity: 'commune',
    emoji: '🏖️',
    tagline: 'Bancs de sable & baïnes landaises',
    fact: 'Les bancs de sable mobiles des Landes forment des baïnes dont les courants de sortie peuvent dépasser 2 m/s à mi-marée.',
    source: 'IFREMER / SHOM — Dynamique sédimentaire aquitaine',
  },
  {
    id: 'spot-lacanau-centrale',
    title: 'Plage Centrale — Lacanau',
    category: 'spot',
    rarity: 'commune',
    emoji: '🏄',
    tagline: 'Vigie surf ouverte toute l’année',
    fact: 'Sur le littoral français, le suivi sanitaire officiel des baignades se concentre surtout de juin à septembre, laissant l’automne et l’hiver peu documentés.',
    source: 'Directive européenne 2006/7/CE sur les eaux de baignade',
  },
  {
    id: 'spot-parlementia',
    title: 'Parlementia — Guéthary',
    category: 'spot',
    rarity: 'rare',
    emoji: '🪨',
    tagline: 'Reef d’eau profonde du Pays basque',
    fact: 'Ce récif fonctionne sur les houles longues d’hiver et borde des zones rocheuses à algues sensibles aux apports excessifs de nutriments.',
    source: 'Office français de la biodiversité (OFB)',
  },
  {
    id: 'spot-la-torche',
    title: 'La Torche — Plomeur',
    category: 'spot',
    rarity: 'rare',
    emoji: '🌬️',
    tagline: 'Pointe granitique en baie d’Audierne',
    fact: 'Exposée aux dépressions de l’Atlantique Nord, la pointe est un site sentinelle d’échouage des macro-déchets transportés par les courants.',
    source: 'Réseau OSPAR / Surfrider — Suivi des déchets marins',
  },
  {
    id: 'spot-la-graviere',
    title: 'La Gravière — Hossegor',
    category: 'spot',
    rarity: 'legendaire',
    emoji: '👑',
    tagline: 'Tubes puissants sculptés par le gouf',
    fact: 'Le canyon sous-marin de Capbreton, profond de plus de 3 000 m au large, focalise directement l’énergie des grosses houles sur le banc de sable.',
    source: 'SHOM / CNRS — Morphologie du gouf de Capbreton',
  },

  // --- ESPÈCES MARINES (6) ---
  {
    id: 'espece-zostere',
    title: 'Zostère marine',
    category: 'espece',
    rarity: 'commune',
    emoji: '🌿',
    tagline: 'Nurserie sous-marine des côtes',
    fact: 'Plante à fleurs marine formant des herbiers qui abritent les jeunes poissons, stabilisent les fonds sableux et stockent durablement du carbone.',
    source: 'Office français de la biodiversité (OFB) — Herbiers marins',
  },
  {
    id: 'espece-goeland',
    title: 'Oiseaux marins pélagiques',
    category: 'espece',
    rarity: 'commune',
    emoji: '🕊️',
    tagline: 'Sentinelles du plastique flottant',
    fact: 'De nombreux oiseaux marins de l’Atlantique Nord ingèrent par erreur des débris plastiques dérivants confondus avec des proies en surface.',
    source: 'Convention OSPAR — Indicateur déchets marins',
  },
  {
    id: 'espece-fucus',
    title: 'Fucus vésiculeux (Goémon)',
    category: 'espece',
    rarity: 'commune',
    emoji: '🪸',
    tagline: 'Bio-indicateur des estrans rocheux',
    fact: 'Cette algue brune de la zone intertidale oxygène le littoral et sert d’indicateur biologique de l’état écologique des eaux côtières.',
    source: 'IFREMER — Suivi DCE des macroalgues',
  },
  {
    id: 'espece-hippocampe',
    title: 'Hippocampe moucheté',
    category: 'espece',
    rarity: 'rare',
    emoji: '🐡',
    tagline: 'Hôte discret des herbiers littoraux',
    fact: 'Présent sur les côtes atlantiques françaises, il est particulièrement vulnérable à la dégradation des herbiers et aux mouillages répétés.',
    source: 'UICN France — Liste rouge & programme Hippo-ATLAS',
  },
  {
    id: 'espece-dauphin',
    title: 'Dauphin commun',
    category: 'espece',
    rarity: 'rare',
    emoji: '🐬',
    tagline: 'Grand voyageur du golfe de Gascogne',
    fact: 'Souvent observé au large des spots atlantiques, il subit l’accumulation de contaminants chimiques le long de la chaîne trophique marine.',
    source: 'Observatoire Pelagis (CNRS / La Rochelle Université)',
  },
  {
    id: 'espece-tortue-luth',
    title: 'Tortue luth',
    category: 'espece',
    rarity: 'legendaire',
    emoji: '🐢',
    tagline: 'Migratrice géante de l’Atlantique',
    fact: 'Elle fréquente le golfe de Gascogne pour se nourrir de méduses et risque l’occlusion intestinale lorsqu’elle confond sacs plastiques et proies.',
    source: 'Muséum national d’Histoire naturelle (MNHN)',
  },

  // --- ALERTES POLLUTION (6) ---
  {
    id: 'poll-megots',
    title: 'Alerte Mégots de cigarette',
    category: 'pollution',
    rarity: 'commune',
    emoji: '🚬',
    tagline: 'Petit déchet, toxicité durable',
    fact: 'Un mégot libère nicotine et métaux lourds au contact de l’eau, et son filtre en acétate de cellulose se fragmente en microplastiques persistants.',
    source: 'Surfrider Foundation Europe — Campagne Mégots',
  },
  {
    id: 'poll-creme-solaire',
    title: 'Alerte Filtres UV solaires',
    category: 'pollution',
    rarity: 'commune',
    emoji: '🧴',
    tagline: 'Attention aux filtres chimiques',
    fact: 'Plusieurs filtres UV solaires comme l’oxybenzone se diluent dans l’eau de baignade et affectent les micro-organismes et écosystèmes côtiers.',
    source: 'ANSES / NOAA — Impact marin des filtres UV',
  },
  {
    id: 'poll-ruissellement',
    title: 'Alerte Pluie & ruissellement',
    category: 'pollution',
    rarity: 'commune',
    emoji: '🌧️',
    tagline: 'Vigilance 24–48 h après l’orage',
    fact: 'Les fortes pluies lessivent les sols urbains et agricoles, entraînant une hausse temporaire des bactéries indicatrices de contamination fécale.',
    source: 'Agence européenne pour l’environnement (AEE)',
  },
  {
    id: 'poll-hors-saison',
    title: 'Alerte Trou noir hivernal',
    category: 'pollution',
    rarity: 'rare',
    emoji: '🩺',
    tagline: 'Pourquoi Surfrider compte sur vous',
    fact: 'Otites, gastro-entérites et irritations touchent fréquemment les surfeurs toute l’année alors que les contrôles officiels cessent hors été.',
    source: 'Surfrider Foundation Europe — Surveillance Santé & Eau',
  },
  {
    id: 'poll-larmes-sirene',
    title: 'Alerte Larmes de sirène',
    category: 'pollution',
    rarity: 'rare',
    emoji: '⚪',
    tagline: 'Granulés plastiques industriels',
    fact: 'Ces billes plastiques brutes perdues en mer s’échouent sur les plages atlantiques et fixent des polluants organiques persistants à leur surface.',
    source: 'Surfrider Foundation Europe — Plaidoyer granulés plastiques',
  },
  {
    id: 'poll-hydrocarbures',
    title: 'Alerte Hydrocarbures & dégazages',
    category: 'pollution',
    rarity: 'legendaire',
    emoji: '🛢️',
    tagline: 'Nappe de surface à signaler vite',
    fact: 'Même en couche fine, les hydrocarbures bloquent les échanges oxygène-air en surface et altèrent l’imperméabilité du plumage des oiseaux marins.',
    source: 'CEDRE — Pollutions accidentelles des eaux',
  },
];

export function getCardById(id: string): CasinoCard | undefined {
  return CASINO_CARDS.find((card) => card.id === id);
}

export function drawRarity(rand: () => number = Math.random): CardRarity {
  const roll = rand();
  if (roll < RARITY_PROBABILITIES.commune) return 'commune';
  if (roll < RARITY_PROBABILITIES.commune + RARITY_PROBABILITIES.rare) return 'rare';
  return 'legendaire';
}

export function drawCardForRarity(
  rarity: CardRarity,
  rand: () => number = Math.random,
  excludeIds: ReadonlySet<string> = new Set(),
): CasinoCard {
  const tierCards = CASINO_CARDS.filter((c) => c.rarity === rarity);
  const candidates = tierCards.filter((c) => !excludeIds.has(c.id));
  const pool = candidates.length > 0 ? candidates : tierCards;
  const idx = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
  return pool[idx];
}

export function drawBoosterPack(rand: () => number = Math.random, size = BOOSTER_SIZE): CasinoCard[] {
  const drawn: CasinoCard[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < size; i++) {
    const rarity = drawRarity(rand);
    const card = drawCardForRarity(rarity, rand, seen);
    seen.add(card.id);
    drawn.push(card);
  }
  return drawn;
}

export interface CategoryProgress {
  category: CardCategory;
  label: string;
  owned: number;
  total: number;
  complete: boolean;
}

export interface CollectionProgress {
  uniqueOwned: number;
  totalCards: number;
  duplicateCopies: number;
  byCategory: CategoryProgress[];
  completedCategories: CardCategory[];
  isFullAlbumComplete: boolean;
}

export function getCollectionProgress(collection: Readonly<Record<string, number>>): CollectionProgress {
  const categories: CardCategory[] = ['spot', 'espece', 'pollution'];
  let duplicateCopies = 0;

  for (const card of CASINO_CARDS) {
    const count = collection[card.id] ?? 0;
    if (count > 1) {
      duplicateCopies += count - 1;
    }
  }

  const byCategory: CategoryProgress[] = categories.map((category) => {
    const inCategory = CASINO_CARDS.filter((c) => c.category === category);
    const owned = inCategory.filter((c) => (collection[c.id] ?? 0) > 0).length;
    return {
      category,
      label: CATEGORY_LABELS[category],
      owned,
      total: inCategory.length,
      complete: owned === inCategory.length,
    };
  });

  const completedCategories = byCategory.filter((c) => c.complete).map((c) => c.category);
  const uniqueOwned = byCategory.reduce((acc, c) => acc + c.owned, 0);

  return {
    uniqueOwned,
    totalCards: CASINO_CARDS.length,
    duplicateCopies,
    byCategory,
    completedCategories,
    isFullAlbumComplete: uniqueOwned === CASINO_CARDS.length,
  };
}

export interface OpenBoosterResult {
  ok: boolean;
  error?: string;
  cards: CasinoCard[];
  newCardIds: string[];
  newlyClaimedJackpots: string[];
  jackpotTokensAwarded: number;
  state: CasinoStorageState;
}

export function openBoosterPack(
  waterman: string,
  options: { storage?: StorageLike | null; rand?: () => number; now?: Date } = {},
): OpenBoosterResult {
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const state = readCasinoState(options.storage);
  const { wallet } = getOrCreateWallet(state, waterman, nowIso);

  if (wallet.tokens < BOOSTER_COST) {
    return {
      ok: false,
      error: `Il faut ${BOOSTER_COST} jetons pour ouvrir un booster (solde actuel : ${wallet.tokens}).`,
      cards: [],
      newCardIds: [],
      newlyClaimedJackpots: [],
      jackpotTokensAwarded: 0,
      state,
    };
  }

  const cards = drawBoosterPack(options.rand, BOOSTER_SIZE);
  const nextCollection = { ...wallet.collection };
  const newCardIds: string[] = [];

  for (const card of cards) {
    const prev = nextCollection[card.id] ?? 0;
    if (prev === 0 && !newCardIds.includes(card.id)) {
      newCardIds.push(card.id);
    }
    nextCollection[card.id] = prev + 1;
  }

  const progress = getCollectionProgress(nextCollection);
  const claimedSet = new Set(wallet.jackpotsClaimed);
  const newlyClaimedJackpots: string[] = [];
  let jackpotTokensAwarded = 0;

  for (const cat of progress.completedCategories) {
    const key = `cat:${cat}`;
    if (!claimedSet.has(key)) {
      claimedSet.add(key);
      newlyClaimedJackpots.push(key);
      jackpotTokensAwarded += CATEGORY_JACKPOT_BONUS;
    }
  }

  if (progress.isFullAlbumComplete && !claimedSet.has('album:full')) {
    claimedSet.add('album:full');
    newlyClaimedJackpots.push('album:full');
    jackpotTokensAwarded += FULL_ALBUM_JACKPOT_BONUS;
  }

  const nextState = updateWallet(state, waterman, (current) => {
    let txs = appendTransaction(current.transactions, -BOOSTER_COST, 'Ouverture booster (3 cartes)', nowIso);
    if (jackpotTokensAwarded > 0) {
      txs = appendTransaction(txs, jackpotTokensAwarded, 'JACKPOT collection complétée !', nowIso);
    }
    return {
      ...current,
      tokens: current.tokens - BOOSTER_COST + jackpotTokensAwarded,
      collection: nextCollection,
      jackpotsClaimed: [...claimedSet],
      transactions: txs,
    };
  });

  writeCasinoState(nextState, options.storage);

  return {
    ok: true,
    cards,
    newCardIds,
    newlyClaimedJackpots,
    jackpotTokensAwarded,
    state: nextState,
  };
}

export function recycleDuplicateCards(
  waterman: string,
  options: { storage?: StorageLike | null; now?: Date } = {},
): { recycledCount: number; tokensGained: number; state: CasinoStorageState } {
  const nowIso = (options.now ?? new Date()).toISOString();
  const state = readCasinoState(options.storage);
  const { wallet } = getOrCreateWallet(state, waterman, nowIso);

  let recycledCount = 0;
  const nextCollection: Record<string, number> = {};

  for (const [cardId, count] of Object.entries(wallet.collection)) {
    if (count > 1) {
      recycledCount += count - 1;
      nextCollection[cardId] = 1;
    } else if (count === 1) {
      nextCollection[cardId] = 1;
    }
  }

  if (recycledCount === 0) {
    return { recycledCount: 0, tokensGained: 0, state };
  }

  const tokensGained = recycledCount * DUPLICATE_RECYCLE_TOKENS;
  const nextState = updateWallet(state, waterman, (current) => ({
    ...current,
    tokens: current.tokens + tokensGained,
    collection: nextCollection,
    transactions: appendTransaction(
      current.transactions,
      tokensGained,
      `Recyclage de ${recycledCount} carte(s) en double`,
      nowIso,
    ),
  }));

  writeCasinoState(nextState, options.storage);
  return { recycledCount, tokensGained, state: nextState };
}
