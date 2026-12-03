import { z } from 'zod';
import { PRACTICES, PRODUCTS, SYMPTOMS, WASTE_TYPES, type Crowd, type SurfSessionInput } from '../types';
import { DATE_PATTERN, TIME_PATTERN, durationBetween, isRealDate } from './time';

/**
 * Schéma Zod partagé de la fiche post-session (formulaire, API /api/sessions et serveur MCP).
 * Le serveur ajoute ensuite id, source et createdAt.
 */

/** Plafonds réalistes de fréquentation pour un spot (au-delà : erreur de saisie). */
export const CROWD_LIMITS: Readonly<Crowd> = {
  bathers: 1000,
  practitioners: 500,
  fishingBoats: 100,
  leisureBoats: 200,
  sailBoats: 200,
};

export const MAX_DURATION_MIN = 12 * 60;
export const MAX_WASTE_COUNT = 500;
export const MAX_NOTES_LENGTH = 500;
/** Écart toléré (en minutes) entre durationMin et l'écart début/fin, pour les arrondis. */
export const DURATION_TOLERANCE_MIN = 1;

function counter(max: number, label: string) {
  return z
    .number({ error: `${label} : nombre attendu` })
    .int(`${label} : nombre entier attendu`)
    .min(0, `${label} : ne peut pas être négatif`)
    .max(max, `${label} : ${max} au maximum`);
}

function uniqueList<T extends z.ZodType>(item: T, max: number, label: string) {
  return z
    .array(item)
    .max(max)
    .refine((list) => new Set(list).size === list.length, `${label} : doublon interdit`);
}

const crowdSchema = z.object({
  bathers: counter(CROWD_LIMITS.bathers, 'Baigneurs'),
  practitioners: counter(CROWD_LIMITS.practitioners, 'Pratiquants nautiques'),
  fishingBoats: counter(CROWD_LIMITS.fishingBoats, 'Bateaux de pêche'),
  leisureBoats: counter(CROWD_LIMITS.leisureBoats, 'Bateaux de loisir'),
  sailBoats: counter(CROWD_LIMITS.sailBoats, 'Bateaux à voile'),
});

const wasteSchema = z.object({
  type: z.enum(WASTE_TYPES, { error: 'Type de déchet inconnu' }),
  count: counter(MAX_WASTE_COUNT, 'Nombre de déchets').min(1, 'Nombre de déchets : au moins 1'),
});

const timeSchema = (label: string) => z.string().regex(TIME_PATTERN, `${label} : format HH:mm attendu`);

const baseSchema = z.object({
  spotId: z.string().trim().min(1, 'Spot obligatoire').max(64),
  waterman: z.string().trim().min(1, 'Nom du waterman obligatoire').max(60, 'Nom : 60 caractères au maximum'),
  practice: z.enum(PRACTICES, { error: 'Pratique inconnue' }),
  date: z
    .string()
    .regex(DATE_PATTERN, 'Date : format YYYY-MM-DD attendu')
    .refine(isRealDate, 'Date : jour inexistant'),
  startTime: timeSchema('Heure de début'),
  endTime: timeSchema('Heure de fin'),
  durationMin: z
    .number({ error: 'Durée : nombre attendu' })
    .int('Durée : minutes entières attendues')
    .min(1, 'Durée : au moins 1 minute')
    .max(MAX_DURATION_MIN, `Durée : ${MAX_DURATION_MIN} minutes au maximum`),
  crowd: crowdSchema,
  products: uniqueList(z.enum(PRODUCTS, { error: 'Produit inconnu' }), PRODUCTS.length, 'Produits'),
  waste: z
    .array(wasteSchema)
    .max(WASTE_TYPES.length)
    .refine((list) => new Set(list.map((w) => w.type)).size === list.length, 'Déchets : un type par ligne'),
  symptoms: uniqueList(z.enum(SYMPTOMS, { error: 'Symptôme inconnu' }), SYMPTOMS.length, 'Symptômes'),
  notes: z.string().trim().max(MAX_NOTES_LENGTH, `Notes : ${MAX_NOTES_LENGTH} caractères au maximum`).optional(),
});

export const sessionInputSchema = baseSchema.superRefine((input, ctx) => {
  const span = durationBetween(input.startTime, input.endTime);
  if (span <= 0) {
    ctx.addIssue({ code: 'custom', path: ['endTime'], message: "L'heure de fin doit être après l'heure de début" });
    return;
  }
  if (Math.abs(span - input.durationMin) > DURATION_TOLERANCE_MIN) {
    ctx.addIssue({
      code: 'custom',
      path: ['durationMin'],
      message: `Durée incohérente : ${span} min entre le début et la fin`,
    });
  }
});

export type SessionInput = z.infer<typeof sessionInputSchema>;

/** Erreur de validation à plat, prête à afficher ou à renvoyer en JSON. */
export interface ValidationIssue {
  path: string;
  message: string;
}

export type ParseResult = { ok: true; data: SurfSessionInput } | { ok: false; issues: ValidationIssue[] };

/** Valide une saisie inconnue (corps JSON, arguments MCP) sans lever d'exception. */
export function parseSessionInput(raw: unknown): ParseResult {
  const result = sessionInputSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  };
}
