import { z } from 'zod';
import { ANOMALY_KINDS, type AnomalyKind, type AuditDecision, type AuditDecisionInput } from '../types';
import { formatDateTime } from './format';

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
/** L'action serveur est publique : on borne tout ce qui finit en base. */
export const MAX_SESSION_IDS = 10;
const ID_PATTERN = /^[\w-]{1,64}$/;

const sessionIdsSchema = z
  .string()
  .max(MAX_SESSION_IDS * 65, 'Trop de fiches concernées.')
  .transform((v) => v.split(',').map((id) => id.trim()).filter(Boolean))
  .pipe(
    z
      .array(z.string().regex(ID_PATTERN, 'Identifiant de fiche invalide.'))
      .max(MAX_SESSION_IDS, 'Trop de fiches concernées.'),
  );

const decisionSchema = z
  .object({
    spotId: z.string().trim().regex(ID_PATTERN, 'Spot manquant ou invalide.'),
    anomaly: z.enum(ANOMALY_KINDS, { error: "Type d'anomalie inconnu." }),
    sessionIds: sessionIdsSchema,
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

/**
 * Dernière décision prise sur un cas : même type d'anomalie et, si on la précise, mêmes fiches.
 * Les décisions arrivent de la plus récente à la plus ancienne (contrat de src/lib/data).
 */
export function latestDecisionFor(
  decisions: AuditDecision[],
  anomaly: AnomalyKind,
  sessionIds?: string[],
): AuditDecision | null {
  const sameIds = (ids: string[]) => !sessionIds || (ids.length === sessionIds.length && ids.every((id) => sessionIds.includes(id)));
  return decisions.find((d) => d.anomaly === anomaly && sameIds(d.sessionIds)) ?? null;
}

/** Résumé texte d'une décision, prêt à afficher (et à envoyer au navigateur sans embarquer zod). */
export interface DecisionSummary {
  choice: AuditDecision['choice'];
  text: string;
}

export function summarizeDecision(decision: AuditDecision | null): DecisionSummary | null {
  if (!decision) return null;
  return {
    choice: decision.choice,
    text: `${CHOICE_LABELS[decision.choice]} le ${formatDateTime(decision.at)} : « ${decision.reason} »`,
  };
}
