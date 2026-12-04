import { describe, expect, it } from 'vitest';
import { cleanText, formatGuarantee, fromDecathlon, groupAttributes, resizedImage, type DecathlonRaw } from './decathlon';

const RAW: DecathlonRaw = {
  supermodelId: '1',
  webLabel: 'Chaussettes de test',
  brandLabel: 'DECATHLON',
  natureLabel: 'chaussettes',
  url: 'p/chaussettes/1/c1m2',
  catchline: 'Coton , doux  et\n\nsolide.',
  designedFor: 'le joueur débutant.',
  reviews: { notation: 4.5, count: 12 },
  climateImpactKgCO2e: { total: '1.4533529135075465' },
  guarantee: '1',
  communicationWeight: '0.112 kg',
  maintenanceAdv: 'Laver à 30 °C.\nNe pas sécher en machine.',
  storageAdv: 'Stocker au sec.',
  functionalities: [{ functionalityTitle: 'La bouclette', functionalityValue: 'Tissu  plus épais.' }],
  productBenefits: [{ productBenefitLabel: 'résistance', productBenefitValue: 'Talon renforcé.' }],
  structurationValues: [
    { structurationTypeLabel: 'niveau de pratique', structurationValueLabel: 'débutant' },
    { structurationTypeLabel: 'zones renforcées', structurationValueLabel: 'renforts talons' },
    { structurationTypeLabel: 'zones renforcées', structurationValueLabel: 'renforts pointes' },
    { structurationTypeLabel: 'autonomie (en km)', structurationValueLabel: 'Non concerné' },
  ],
  sports: [{ sportLabel: 'tennis' }],
  models: [
    {
      modelId: '42',
      webLabel: 'Chaussettes  noires',
      colors: [{ colorLabel: 'noir', colorHexa: '#000000' }],
      composition: '80 % coton',
      image: 'https://cdn.test/p1/picture.jpg',
      skus: [{ size: '39/42', price: 3.99, availability: true }],
    },
  ],
};

const EXTRAS = { id: 'chaussettes-test', easyRead: ['Des chaussettes.'], reviews: [] };

describe('cleanText', () => {
  it('retire les espaces avant les virgules, les doubles espaces et les lignes vides', () => {
    expect(cleanText('Coton , doux  et\n\n  solide. ')).toBe('Coton, doux et\nsolide.');
    expect(cleanText('  ,  léger   ,\t\trespirant  , ')).toBe(', léger, respirant,');
  });
});

describe('formatGuarantee', () => {
  it('écrit la durée en années', () => {
    expect(formatGuarantee('1')).toBe('1 an');
    expect(formatGuarantee('2\nGarantie à vie pour le cadre.')).toBe('2 ans. Garantie à vie pour le cadre.');
  });

  it('garde un texte libre tel quel', () => {
    expect(formatGuarantee('à vie')).toBe('à vie');
  });
});

describe('groupAttributes', () => {
  it('regroupe les valeurs par type et retire le niveau et les « non concerné »', () => {
    expect(groupAttributes(RAW.structurationValues)).toEqual([
      { label: 'Zones renforcées', text: 'renforts talons, renforts pointes' },
    ]);
  });
});

describe('fromDecathlon', () => {
  const product = fromDecathlon(RAW, EXTRAS);

  it('normalise les champs affichés', () => {
    expect(product).toMatchObject({
      id: 'chaussettes-test',
      origin: 'decathlon',
      sourceUrl: 'https://www.decathlon.fr/p/chaussettes/1/c1m2',
      catchline: 'Coton, doux et\nsolide.',
      levels: ['débutant'],
      sports: ['tennis'],
      rating: { average: 4.5, count: 12 },
      guarantee: '1 an',
      climateKgCO2e: 1.45,
      composition: '80 % coton',
      benefits: [{ label: 'Résistance', text: 'Talon renforcé.' }],
      features: [{ label: 'La bouclette', text: 'Tissu plus épais.' }],
      care: ['Laver à 30 °C.', 'Ne pas sécher en machine.', 'Stocker au sec.'],
      warnings: [],
      easyRead: ['Des chaussettes.'],
    });
  });

  it('transforme chaque modèle en variante avec ses tailles', () => {
    expect(product.variants).toEqual([
      {
        id: '42',
        label: 'Chaussettes noires',
        color: { label: 'noir', hex: '#000000' },
        image: 'https://cdn.test/p1/picture.jpg',
        sizes: [{ label: '39/42', price: 3.99, available: true }],
      },
    ]);
  });

  it('tolère l’absence d’impact carbone et de couleur', () => {
    const bare = fromDecathlon(
      { ...RAW, climateImpactKgCO2e: undefined, models: [{ ...RAW.models[0], colors: [] }] },
      EXTRAS,
    );
    expect(bare.climateKgCO2e).toBeUndefined();
    expect(bare.variants[0].color).toBeUndefined();
  });
});

describe('resizedImage', () => {
  it('demande au CDN une image redimensionnée au format moderne', () => {
    expect(resizedImage('https://cdn.test/p1/picture.jpg', 600)).toBe(
      'https://cdn.test/p1/picture.jpg?format=auto&quality=60&f=600x600',
    );
  });
});
