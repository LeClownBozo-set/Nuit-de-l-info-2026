import type { CatalogProduct } from '@/components/product/types';

/**
 * Fiches d'exemple rédigées par l'équipe au format du catalogue, pour relier l'équipement au milieu.
 * Ce ne sont pas des produits commerciaux : pas de marque, pas de note client.
 */

const WETSUIT_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

function wetsuitVariant(id: string, label: string, price: number) {
  return { id, label, sizes: WETSUIT_SIZES.map((size) => ({ label: size, price, available: true })) };
}

export const COMBINAISON: CatalogProduct = {
  id: 'combinaison-surf-caoutchouc-naturel',
  origin: 'line-up',
  name: 'Combinaison de surf intégrale en caoutchouc naturel',
  brand: 'Fiche d’exemple Line-up',
  nature: 'combinaison de surf',
  catchline:
    'Une combinaison intégrale pour surfer toute l’année sur la côte atlantique. Trois épaisseurs, à choisir selon la température de l’eau du spot.',
  designedFor: 'le surfeur régulier qui va à l’eau toute l’année, de l’été au cœur de l’hiver.',
  levels: ['tous niveaux'],
  sports: ['surf', 'bodyboard'],
  guarantee: '2 ans',
  composition: 'Caoutchouc naturel issu d’hévéas certifiés FSC, doublure en polyester recyclé.',
  benefits: [
    { label: 'Chaleur', text: 'Coutures collées et cousues : l’eau froide entre peu.' },
    { label: 'Liberté de mouvement', text: 'Épaules plus fines pour ramer sans fatigue.' },
    { label: 'Matière', text: 'Caoutchouc naturel au lieu du néoprène issu du pétrole.' },
  ],
  features: [
    {
      label: 'Néoprène pétrolier ou caoutchouc naturel',
      text: 'La plupart des combinaisons sont en néoprène, un caoutchouc synthétique fabriqué à partir de pétrole. Celle-ci utilise du caoutchouc naturel récolté sur des hévéas : l’isolation est comparable, la matière est d’origine végétale.',
    },
    {
      label: 'Lire une épaisseur',
      text: 'Le premier chiffre donne l’épaisseur au torse, le second aux bras et aux jambes, en millimètres. Plus l’eau est froide, plus il faut d’épaisseur, au prix d’un peu de souplesse.',
    },
    {
      label: 'Durabilité',
      text: 'Rincée à l’eau douce après chaque session et séchée à l’ombre, une combinaison garde son isolation plusieurs saisons. Une petite déchirure se répare avec de la colle néoprène : la combinaison dure plus longtemps et c’est un déchet en moins.',
    },
  ],
  attributes: [
    { label: 'Fermeture', text: 'zip dans le dos' },
    { label: 'Coutures', text: 'collées et cousues' },
    { label: 'Doublure', text: 'polyester recyclé' },
  ],
  care: [
    'Rincer à l’eau douce après chaque session, à l’intérieur comme à l’extérieur.',
    'Sécher à l’ombre, à l’envers, sur un cintre large.',
    'Ne pas laver en machine, ne pas repasser.',
  ],
  warnings: [],
  variants: [
    wetsuitVariant('combi-5-4', 'Combinaison 5/4 mm', 239.99),
    wetsuitVariant('combi-4-3', 'Combinaison 4/3 mm', 199.99),
    wetsuitVariant('combi-3-2', 'Combinaison 3/2 mm', 159.99),
  ],
  sizeChart: {
    columns: ['Taille', 'Votre taille', 'Tour de poitrine'],
    rows: [
      ['XS', '160 à 167 cm', '84 à 89 cm'],
      ['S', '167 à 173 cm', '89 à 94 cm'],
      ['M', '173 à 179 cm', '94 à 100 cm'],
      ['L', '179 à 185 cm', '100 à 106 cm'],
      ['XL', '185 à 191 cm', '106 à 112 cm'],
    ],
  },
  wetsuit: {
    material: 'caoutchouc naturel',
    thicknesses: [
      { label: '5/4', minSeaTempC: 8, maxSeaTempC: 12, variantId: 'combi-5-4' },
      { label: '4/3', minSeaTempC: 12, maxSeaTempC: 16, variantId: 'combi-4-3' },
      { label: '3/2', minSeaTempC: 16, maxSeaTempC: 20, variantId: 'combi-3-2' },
    ],
  },
  easyRead: [
    'C’est une combinaison pour surfer quand l’eau est froide.',
    'Elle existe en 3 épaisseurs : 5/4, 4/3 et 3/2.',
    'Plus l’eau est froide, plus la combinaison doit être épaisse.',
    'Elle est faite avec du caoutchouc qui vient des arbres, pas du pétrole.',
    'Après le surf, rincez-la à l’eau douce. Faites-la sécher à l’ombre.',
  ],
  reviews: [
    {
      author: 'Maëlle',
      level: 'confirme',
      usage: 'hiver',
      rating: 5,
      text: 'La 5/4 tient chaud deux heures en janvier à La Torche. Aucune entrée d’eau par les coutures.',
    },
    {
      author: 'Hugo',
      level: 'debutant',
      usage: 'ecole de surf',
      rating: 4,
      text: 'Facile à enfiler quand on débute. Un peu raide les premières sessions, puis elle se fait.',
    },
    {
      author: 'Sofiane',
      level: 'confirme',
      usage: 'printemps',
      rating: 4,
      text: 'La 4/3 est parfaite d’avril à juin dans les Landes. Le zip dans le dos laisse passer un filet d’eau.',
    },
    {
      author: 'Claire',
      level: 'debutant',
      usage: 'hiver',
      rating: 3,
      text: 'Chaude mais longue à sécher : il faut deux jours en hiver dans un appartement.',
    },
    {
      author: 'Tom',
      level: 'confirme',
      usage: 'ete',
      rating: 5,
      text: 'La 3/2 suffit tout l’été au Pays basque, et la matière ne sent pas le pétrole.',
    },
  ],
};

export const CREME_SOLAIRE: CatalogProduct = {
  id: 'creme-solaire-minerale-spf50',
  origin: 'line-up',
  name: 'Crème solaire minérale SPF 50',
  brand: 'Fiche d’exemple Line-up',
  nature: 'crème solaire',
  catchline:
    'Une protection solaire à filtres minéraux uniquement, pensée pour les longues sessions et pour l’eau du spot.',
  designedFor: 'les surfeurs et nageurs qui passent des heures à l’eau et veulent limiter ce qu’ils y laissent.',
  levels: ['tous niveaux'],
  sports: ['surf', 'paddle', 'nage'],
  composition: 'Oxyde de zinc non nano, huiles végétales, cire d’abeille. Sans parfum.',
  benefits: [
    { label: 'Protection', text: 'SPF 50, contre les UVA et les UVB.' },
    { label: 'Tenue', text: 'Texture épaisse qui reste sur la peau pendant 80 minutes dans l’eau.' },
    { label: 'Formule', text: 'Sans oxybenzone ni octinoxate.' },
  ],
  features: [
    {
      label: 'Filtres minéraux',
      text: 'L’oxyde de zinc forme un écran à la surface de la peau et renvoie les UV. Il est utilisé sous forme non nano : les particules sont trop grosses pour traverser la peau.',
    },
    {
      label: 'Ce qui n’est pas dedans',
      text: 'Pas d’oxybenzone ni d’octinoxate. Ces deux filtres chimiques sont mis en cause dans le blanchiment des coraux, et Hawaï interdit la vente des crèmes qui en contiennent depuis 2021.',
    },
    {
      label: 'Moins de crème dans l’eau',
      text: 'Appliquer 20 minutes avant d’aller à l’eau pour que la crème se fixe. Couvrir le corps avec un lycra ou une combinaison et garder la crème pour le visage, les mains et la nuque : on en utilise beaucoup moins.',
    },
  ],
  attributes: [
    { label: 'Indice', text: 'SPF 50' },
    { label: 'Résistance à l’eau', text: 'très résistante (80 minutes)' },
    { label: 'Texture', text: 'blanche, légèrement teintée' },
  ],
  care: ['Conserver à l’abri de la chaleur.', 'Le tube vide se jette avec les emballages.'],
  warnings: [
    'Renouveler l’application après 80 minutes dans l’eau ou après s’être essuyé.',
    'Éviter de s’exposer entre 12 h et 16 h.',
  ],
  variants: [
    {
      id: 'creme-tube',
      label: 'Tube',
      sizes: [
        { label: '50 ml', price: 12.99, available: true },
        { label: '100 ml', price: 19.99, available: true },
      ],
    },
  ],
  sunscreen: {
    spf: 50,
    filters: ['oxyde de zinc non nano'],
    without: ['oxybenzone', 'octinoxate'],
    waterImpact: [
      'Les filtres chimiques comme l’oxybenzone se retrouvent dans l’eau des plages fréquentées et sont mis en cause dans le blanchiment des coraux.',
      'Même « résistante à l’eau », une crème se dépose en partie dans l’eau pendant la session.',
      'Le geste le plus efficace : un lycra ou une combinaison, et de la crème seulement sur la peau découverte.',
    ],
  },
  easyRead: [
    'Cette crème protège la peau du soleil.',
    'Elle protège beaucoup : son indice est 50.',
    'Elle utilise un minéral, l’oxyde de zinc. Il abîme moins la mer que d’autres crèmes.',
    'Mettez la crème 20 minutes avant d’aller dans l’eau.',
    'Remettez de la crème après 80 minutes dans l’eau.',
    'Un t-shirt de surf protège aussi du soleil. Vous utilisez alors moins de crème.',
  ],
  reviews: [
    {
      author: 'Jade',
      level: 'confirme',
      usage: 'surf',
      rating: 5,
      text: 'Tient deux heures de session sur le visage sans couler dans les yeux.',
    },
    {
      author: 'Bastien',
      level: 'debutant',
      usage: 'paddle',
      rating: 4,
      text: 'Protège bien, pas de coup de soleil après une matinée en paddle. Laisse un film blanc.',
    },
    {
      author: 'Emma',
      level: 'confirme',
      usage: 'surf',
      rating: 3,
      text: 'Efficace mais difficile à étaler quand il fait froid. Il faut la réchauffer dans les mains.',
    },
    {
      author: 'Noah',
      level: 'debutant',
      usage: 'nage',
      rating: 5,
      text: 'Pas de picotement dans les yeux en nageant, contrairement à ma crème habituelle.',
    },
  ],
};
