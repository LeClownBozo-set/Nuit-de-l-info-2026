import { fromDecathlon, type DecathlonRaw } from '@/components/product/decathlon';
import type { CatalogProduct } from '@/components/product/types';
import chaussettesRaw from './decathlon-chaussettes.json';
import veloRaw from './decathlon-velo-gravel.json';

export const CHAUSSETTES: CatalogProduct = fromDecathlon(chaussettesRaw as DecathlonRaw, {
  id: 'chaussettes-rs-100',
  sizeChart: {
    columns: ['Taille', 'Pointures'],
    rows: [
      ['35/38', 'du 35 au 38'],
      ['39/42', 'du 39 au 42'],
      ['43/46', 'du 43 au 46'],
    ],
  },
  easyRead: [
    'Ce sont des chaussettes pour faire du sport.',
    'Elles sont surtout en coton. Le coton est doux.',
    'Le talon et le bout du pied sont plus épais. Les chaussettes s’usent moins vite.',
    'Il y a 3 paires dans le paquet.',
    'Choisissez la taille de votre pointure. Par exemple : vous chaussez du 40, prenez 39/42.',
    'Lavez-les en machine avec un programme doux.',
  ],
  reviews: [
    {
      author: 'Inès',
      level: 'debutant',
      usage: 'tennis',
      rating: 5,
      text: 'Confortables dès le premier cours. Le lot de 3 tient une saison sans trou.',
    },
    {
      author: 'Marc',
      level: 'confirme',
      usage: 'padel',
      rating: 4,
      text: 'Bon maintien et bouclette agréable sous le pied. Un peu chaudes en été.',
    },
    {
      author: 'Lucie',
      level: 'debutant',
      usage: 'quotidien',
      rating: 5,
      text: 'Je les porte aussi au travail. Elles ne bougent pas dans la chaussure.',
    },
    {
      author: 'Thomas',
      level: 'confirme',
      usage: 'tennis',
      rating: 3,
      text: 'Le coton garde la transpiration sur les longs matchs. Correct pour le prix.',
    },
    {
      author: 'Awa',
      level: 'debutant',
      usage: 'padel',
      rating: 4,
      text: 'Taille bien. Les renforts au talon évitent les ampoules.',
    },
    {
      author: 'Yann',
      level: 'confirme',
      usage: 'quotidien',
      rating: 2,
      text: 'L’élastique se détend après une vingtaine de lavages à 40 degrés.',
    },
  ],
});

export const VELO_GRAVEL: CatalogProduct = fromDecathlon(veloRaw as DecathlonRaw, {
  id: 'velo-gravel-grvl-af',
  sizeChart: {
    columns: ['Taille', 'Votre taille', 'Poids du vélo', 'Cintre', 'Potence', 'Manivelles', 'Tige de selle'],
    rows: [
      ['XS', '154 à 165 cm', '10,50 kg', '400 mm', '60 mm', '165 mm', '300 mm'],
      ['S', '165 à 173 cm', '10,70 kg', '420 mm', '70 mm', '165 mm', '300 mm'],
      ['M', '173 à 180 cm', '10,88 kg', '440 mm', '80 mm', '172,5 mm', '350 mm'],
      ['L', '180 à 188 cm', '10,95 kg', '440 mm', '90 mm', '172,5 mm', '350 mm'],
      ['XL', '188 à 200 cm', '10,98 kg', '460 mm', '100 mm', '175 mm', '350 mm'],
    ],
  },
  easyRead: [
    'C’est un vélo pour rouler sur la route et sur les chemins.',
    'Il a 12 vitesses. Les vitesses aident à monter les côtes.',
    'Les freins sont puissants, même sous la pluie.',
    'Les pneus sont larges. Ils tiennent bien sur les cailloux.',
    'Le vélo pèse environ 11 kilos.',
    'Votre poids et vos bagages ne doivent pas dépasser 110 kilos.',
    'Choisissez la taille du vélo avec votre taille. Par exemple : vous mesurez 1,75 mètre, prenez la taille M.',
  ],
  reviews: [
    {
      author: 'Julien',
      level: 'confirme',
      usage: 'bikepacking',
      rating: 5,
      text: 'Trois jours chargé sur les chemins du Vercors sans souci. Les inserts de fourche sont très pratiques.',
    },
    {
      author: 'Sarah',
      level: 'debutant',
      usage: 'velotaf',
      rating: 5,
      text: 'Mon premier vélo à cintre courbe. Position confortable, freins rassurants sous la pluie.',
    },
    {
      author: 'Karim',
      level: 'confirme',
      usage: 'gravel',
      rating: 4,
      text: 'Transmission Apex précise, 11/44 suffisant pour les raidillons. Les roues sont un peu lourdes.',
    },
    {
      author: 'Nadia',
      level: 'debutant',
      usage: 'gravel',
      rating: 4,
      text: 'Très stable sur le gravier. Le montage des pédales demande un peu d’aide la première fois.',
    },
    {
      author: 'Pierre',
      level: 'confirme',
      usage: 'velotaf',
      rating: 3,
      text: 'Les pneus de 45 freinent sur route. Passé en 38 pour aller au travail, c’est mieux.',
    },
    {
      author: 'Léa',
      level: 'confirme',
      usage: 'gravel',
      rating: 5,
      text: 'Cadre alu nerveux et fourche carbone qui filtre bien. Passage en tubeless sans difficulté.',
    },
  ],
});
