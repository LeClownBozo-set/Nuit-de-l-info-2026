import { describe, expect, it, vi } from 'vitest';
import { anonymizeWaterman } from './anonymize';

describe('anonymizeWaterman', () => {
  it('donne un pseudonyme stable qui ne contient pas le nom', () => {
    const alias = anonymizeWaterman('Maïa', '');
    expect(alias).toMatch(/^Waterman #[0-9A-Z]{6}$/);
    expect(alias).not.toContain('Maïa');
    expect(anonymizeWaterman('  maïa ', '')).toBe(alias);
  });

  it('distingue deux personnes', () => {
    expect(anonymizeWaterman('Lucas', '')).not.toBe(anonymizeWaterman('Inès', ''));
    expect(anonymizeWaterman('Lucas', 'sel')).not.toBe(anonymizeWaterman('Inès', 'sel'));
  });

  it('gère un nom vide', () => {
    expect(anonymizeWaterman('', '')).toBe('Waterman #000000');
  });

  it('avec un sel secret, change de pseudonyme et ne se retrouve pas sans le sel', () => {
    const salted = anonymizeWaterman('Maïa', 'sel-secret');
    expect(salted).toMatch(/^Waterman #[0-9A-Z]{6}$/);
    expect(salted).toBe(anonymizeWaterman(' MAÏA', 'sel-secret'));
    expect(salted).not.toBe(anonymizeWaterman('Maïa', ''));
    expect(salted).not.toBe(anonymizeWaterman('Maïa', 'autre-sel'));
  });

  it('lit le sel dans PSEUDONYM_SALT par défaut', () => {
    vi.stubEnv('PSEUDONYM_SALT', 'sel-env');
    expect(anonymizeWaterman('Tom')).toBe(anonymizeWaterman('Tom', 'sel-env'));
    vi.unstubAllEnvs();
  });
});
