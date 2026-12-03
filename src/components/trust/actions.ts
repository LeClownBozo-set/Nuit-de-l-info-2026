'use server';

import { refresh } from 'next/cache';
import { addAuditDecision, getSpot } from '@/lib/data';
import { parseDecision } from '@/lib/stats/decision';

export interface DecisionState {
  status: 'idle' | 'saved' | 'error';
  message: string;
}

/** Enregistre la décision de l'utilisateur dans le journal d'audit persistant (src/lib/data). */
export async function recordAuditDecision(_prev: DecisionState, formData: FormData): Promise<DecisionState> {
  const parsed = parseDecision(Object.fromEntries(formData));
  if (!parsed.ok) return { status: 'error', message: parsed.error };
  if (!(await getSpot(parsed.input.spotId))) return { status: 'error', message: 'Spot inconnu.' };
  await addAuditDecision(parsed.input);
  refresh();
  return { status: 'saved', message: 'Décision enregistrée dans le journal.' };
}
