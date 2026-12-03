import { describe, expect, it } from 'vitest';
import { filterToQuery, parseSessionFilter } from './filters';

describe('parseSessionFilter', () => {
  it('lit les filtres valides depuis un objet searchParams', () => {
    expect(
      parseSessionFilter({ city: ' Lacanau ', spotId: 'lacanau-nord', practice: 'surf', from: '2026-10-01', to: ['2026-12-03', 'x'] }),
    ).toEqual({ city: 'Lacanau', spotId: 'lacanau-nord', practice: 'surf', from: '2026-10-01', to: '2026-12-03' });
  });

  it('lit aussi URLSearchParams', () => {
    expect(parseSessionFilter(new URLSearchParams('practice=nage&from=2026-11-01'))).toEqual({ practice: 'nage', from: '2026-11-01' });
  });

  it('ignore les valeurs invalides ou vides', () => {
    expect(parseSessionFilter({ practice: 'parapente', from: '01/11/2026', to: '2026-13-45', city: '  ', spotId: undefined })).toEqual({});
  });

  it('tronque un texte trop long', () => {
    expect(parseSessionFilter({ city: 'x'.repeat(200) }).city).toHaveLength(80);
  });
});

describe('filterToQuery', () => {
  it('reconstruit la requête des filtres actifs', () => {
    expect(filterToQuery({ city: 'Guéthary', practice: 'surf', from: '' })).toBe('city=Gu%C3%A9thary&practice=surf');
    expect(filterToQuery({})).toBe('');
  });
});
