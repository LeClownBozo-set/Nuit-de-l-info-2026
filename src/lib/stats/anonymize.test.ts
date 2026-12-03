import { describe, expect, it } from 'vitest';
import { anonymizeWaterman } from './anonymize';

describe('anonymizeWaterman', () => {
  it('donne un pseudonyme stable qui ne contient pas le nom', () => {
    const alias = anonymizeWaterman('Maïa');
    expect(alias).toMatch(/^Waterman #[0-9A-Z]{4}$/);
    expect(alias).not.toContain('Maïa');
    expect(anonymizeWaterman('  maïa ')).toBe(alias);
  });

  it('distingue deux personnes', () => {
    expect(anonymizeWaterman('Lucas')).not.toBe(anonymizeWaterman('Inès'));
  });

  it('gère un nom vide', () => {
    expect(anonymizeWaterman('')).toBe('Waterman #0000');
  });
});
