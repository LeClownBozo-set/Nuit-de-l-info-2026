import { z } from 'zod';
import { ANOMALY_KINDS, type AnomalyKind, type AuditDecision, type AuditDecisionInput } from '../types';

/** Décision de l'utilisateur face à une anomalie simulée ou détectée (défi BGH, attendu n°3). */

export const ANOMALY_LABELS: Record<AnomalyKind, string> = {
  duplicate: 'Fiche en double',
  'missing-weather': 'Donnée météo manquante',
  inconsistent: 'Relevé incohérent',
};

export const CHOICE_LABELS: Record<AuditDecision['choice'], string> = {
  accept: 'Correction acceptée',
  'keep-to-verify': 'Laissée « à vérifier »',
};

export const MIN_REASON_LENGTH = 5;
export const MAX_REASON_LENGTH = 300;

const decisionSchema = z
  .object({
    spotId: z.string().trim().min(1, 'Spot manquant.'),
    anomaly: z.enum(ANOMALY_KINDS, { error: "Type d'anomalie inconnu." }),
    sessionIds: z.string().transform((v) => v.split(',').map((id) => id.trim()).filter(Boolean)),
    choice: z.enum(['accept', 'keep-to-verify'], { error: 'Choisissez une option.' }),
    reason: z.string().trim().max(MAX_REASON_LENGTH, `Motif limité à ${MAX_REASON_LENGTH} caractères.`),
  })
  .refine((d) => d.choice === 'accept' || d.reason.length >= MIN_REASON_LENGTH, {
    message: `Indiquez un motif d'au moins ${MIN_REASON_LENGTH} caractères pour laisser l'anomalie à vérifier.`,
    path: ['reason'],
  });

export type DecisionParse = { ok: true; input: AuditDecisionInput } | { ok: false; error: string };

/** Valide les champs du formulaire de décision. Un motif vide sur « accepter » devient un motif par défaut. */
export function parseDecision(fields: Record<string, unknown>): DecisionParse {
  const normalized = Object.fromEntries(
    ['spotId', 'anomaly', 'sessionIds', 'choice', 'reason'].map((k) => [k, typeof fields[k] === 'string' ? fields[k] : '']),
  );
  const result = decisionSchema.safeParse(normalized);
  if (!result.success) return { ok: false, error: result.error.issues[0].message };
  const input = result.data;
  return { ok: true, input: { ...input, reason: input.reason || 'Correction proposée jugée juste.' } };
}
