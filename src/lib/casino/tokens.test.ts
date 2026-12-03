import { describe, expect, it } from 'vitest';
import { generateMockSessions } from '../mocks/sessions';
import { awardTokens } from './tokens';

describe('awardTokens (socle)', () => {
  it('donne des jetons pour une fiche valide', () => {
    expect(awardTokens(generateMockSessions(1)[0]).tokens).toBeGreaterThan(0);
  });
});
