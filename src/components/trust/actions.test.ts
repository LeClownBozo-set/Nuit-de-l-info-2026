import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listAuditDecisions } from '@/lib/data';
import { resetStore } from '@/lib/data/store';
import { recordAuditDecision } from './actions';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));

const IDLE = { status: 'idle' as const, message: '' };

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

const valid = { spotId: 'lacanau-nord', anomaly: 'inconsistent', sessionIds: 'sim-incoherent', choice: 'keep-to-verify', reason: 'À recouper avec le surfeur' };

describe('recordAuditDecision', () => {
  beforeEach(() => {
    resetStore();
  });

  it('enregistre une décision valide dans le journal', async () => {
    expect(await recordAuditDecision(IDLE, form(valid))).toEqual({ status: 'saved', message: 'Décision enregistrée dans le journal.' });
    const [decision] = await listAuditDecisions('lacanau-nord');
    expect(decision).toMatchObject({ anomaly: 'inconsistent', choice: 'keep-to-verify', sessionIds: ['sim-incoherent'] });
  });

  it('refuse un formulaire invalide sans rien écrire', async () => {
    const result = await recordAuditDecision(IDLE, form({ ...valid, reason: '' }));
    expect(result.status).toBe('error');
    expect(await listAuditDecisions()).toEqual([]);
  });

  it('refuse un spot qui n’existe pas', async () => {
    expect(await recordAuditDecision(IDLE, form({ ...valid, spotId: 'spot-invente' }))).toEqual({ status: 'error', message: 'Spot inconnu.' });
    expect(await listAuditDecisions()).toEqual([]);
  });
});
