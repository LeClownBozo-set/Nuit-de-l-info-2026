import { z } from 'zod';
import {
  PRACTICES,
  PRODUCTS,
  SYMPTOMS,
  WASTE_TYPES,
  type SurfSessionInput,
} from '../types';

export const MAX_SPOT_ID_LENGTH = 100;
export const MAX_WATERMAN_LENGTH = 80;
export const MAX_NOTES_LENGTH = 500;
export const MIN_DURATION_MIN = 1;
export const MAX_DURATION_MIN = 720;
export const MAX_WASTE_COUNT = 200;
export const MIN_YEAR = 2000;
export const MAX_YEAR = 2100;

export const CROWD_LIMITS = {
  bathers: 500,
  practitioners: 300,
  fishingBoats: 100,
  leisureBoats: 150,
  sailBoats: 100,
} as const;

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  if (year < MIN_YEAR || year > MAX_YEAR) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function parseTimeToMinutes(timeStr: string): number | null {
  const match = TIME_REGEX.exec(timeStr.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatMinutesToTime(totalMin: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMin)));
  return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
}

export function computeDurationMin(startTime: string, endTime: string): number | null {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  if (startMin === null || endMin === null || endMin <= startMin) return null;
  return endMin - startMin;
}

export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Calcule un créneau valide (startTime < endTime) pour une durée donnée à partir de l'heure de fin.
 * Si l'heure de fin est juste après minuit (ex. 00:20 pour 90 min), décale le créneau à 00:00 → 01:30
 * pour rester sur la même journée et satisfaire endTime > startTime.
 */
export function computeTimeRangeFromEnd(
  endTime: string,
  durationMin: number,
): { startTime: string; endTime: string; durationMin: number } {
  const safeDuration = Math.max(MIN_DURATION_MIN, Math.min(MAX_DURATION_MIN, Math.round(durationMin)));
  const rawEnd = parseTimeToMinutes(endTime) ?? safeDuration;
  const adjustedEnd = Math.max(safeDuration, Math.min(23 * 60 + 59, rawEnd));
  const startMin = adjustedEnd - safeDuration;
  return {
    startTime: formatMinutesToTime(startMin),
    endTime: formatMinutesToTime(adjustedEnd),
    durationMin: safeDuration,
  };
}

export function buildQuickTimeRange(
  now: Date,
  durationMin: number,
): { date: string; startTime: string; endTime: string; durationMin: number } {
  const endTime = formatMinutesToTime(now.getHours() * 60 + now.getMinutes());
  return {
    date: formatLocalDate(now),
    ...computeTimeRangeFromEnd(endTime, durationMin),
  };
}

function hasUniqueValues<T>(items: readonly T[]): boolean {
  return new Set(items).size === items.length;
}

function boundedCrowdInt(max: number, label: string) {
  return z
    .number({ error: `Le nombre de ${label} doit être un nombre.` })
    .int(`Le nombre de ${label} doit être un entier.`)
    .min(0, `Le nombre de ${label} doit être positif ou nul.`)
    .max(max, `Le nombre de ${label} ne peut pas dépasser ${max}.`);
}

export const crowdSchema = z.object({
  bathers: boundedCrowdInt(CROWD_LIMITS.bathers, 'baigneurs'),
  practitioners: boundedCrowdInt(CROWD_LIMITS.practitioners, 'pratiquants nautiques'),
  fishingBoats: boundedCrowdInt(CROWD_LIMITS.fishingBoats, 'bateaux de pêche'),
  leisureBoats: boundedCrowdInt(CROWD_LIMITS.leisureBoats, 'bateaux de loisir'),
  sailBoats: boundedCrowdInt(CROWD_LIMITS.sailBoats, 'bateaux à voile'),
});

export const wasteObservationSchema = z.object({
  type: z.enum(WASTE_TYPES, { error: 'Type de déchet invalide.' }),
  count: z
    .number({ error: 'Le nombre de déchets doit être un nombre.' })
    .int('Le nombre de déchets doit être un entier.')
    .min(1, 'Un déchet signalé doit avoir un compteur d’au moins 1.')
    .max(MAX_WASTE_COUNT, `Le compteur par type de déchet ne peut pas dépasser ${MAX_WASTE_COUNT}.`),
});

export const sessionInputShape = {
  spotId: z
    .string({ error: 'Le spot est obligatoire.' })
    .trim()
    .min(1, 'Le spot est obligatoire.')
    .max(MAX_SPOT_ID_LENGTH, `L’identifiant du spot ne peut pas dépasser ${MAX_SPOT_ID_LENGTH} caractères.`),
  waterman: z
    .string({ error: 'Le nom du waterman est obligatoire.' })
    .trim()
    .min(1, 'Le nom du waterman est obligatoire.')
    .max(MAX_WATERMAN_LENGTH, `Le nom du waterman ne peut pas dépasser ${MAX_WATERMAN_LENGTH} caractères.`),
  practice: z.enum(PRACTICES, { error: 'Pratique nautique invalide.' }),
  date: z
    .string({ error: 'La date est obligatoire.' })
    .trim()
    .regex(DATE_REGEX, 'Format de date attendu : AAAA-MM-JJ.')
    .refine(isValidCalendarDate, 'Date calendaire invalide.'),
  startTime: z
    .string({ error: 'L’heure de début est obligatoire.' })
    .trim()
    .regex(TIME_REGEX, 'Format d’heure de début attendu : HH:mm.'),
  endTime: z
    .string({ error: 'L’heure de fin est obligatoire.' })
    .trim()
    .regex(TIME_REGEX, 'Format d’heure de fin attendu : HH:mm.'),
  durationMin: z
    .number({ error: 'La durée est obligatoire.' })
    .int('La durée doit être un entier en minutes.')
    .min(MIN_DURATION_MIN, `La durée minimale est de ${MIN_DURATION_MIN} minute.`)
    .max(MAX_DURATION_MIN, `La durée maximale est de ${MAX_DURATION_MIN} minutes (12 h).`),
  crowd: crowdSchema,
  products: z
    .array(z.enum(PRODUCTS, { error: 'Produit invalide.' }))
    .refine(hasUniqueValues, 'Chaque produit ne peut apparaître qu’une seule fois.'),
  waste: z
    .array(wasteObservationSchema)
    .refine(
      (items) => hasUniqueValues(items.map((item) => item.type)),
      'Chaque type de déchet ne peut apparaître qu’une seule fois.',
    ),
  symptoms: z
    .array(z.enum(SYMPTOMS, { error: 'Symptôme invalide.' }))
    .refine(hasUniqueValues, 'Chaque symptôme ne peut apparaître qu’une seule fois.'),
  notes: z
    .string()
    .trim()
    .max(MAX_NOTES_LENGTH, `Les notes ne peuvent pas dépasser ${MAX_NOTES_LENGTH} caractères.`)
    .optional(),
};

/**
 * Schéma Zod partagé de validation d'une fiche post-session.
 * Utilisé par le formulaire (/session/new), la route API (/api/sessions) et le serveur MCP (/api/mcp).
 */
export const sessionInputSchema = z.object(sessionInputShape).superRefine((data, ctx) => {
  const startMin = parseTimeToMinutes(data.startTime);
  const endMin = parseTimeToMinutes(data.endTime);
  if (startMin === null || endMin === null) return;

  if (endMin <= startMin) {
    ctx.addIssue({
      code: 'custom',
      path: ['endTime'],
      message: 'L’heure de fin doit être strictement postérieure à l’heure de début.',
    });
    return;
  }

  const expectedDuration = endMin - startMin;
  if (data.durationMin !== expectedDuration) {
    ctx.addIssue({
      code: 'custom',
      path: ['durationMin'],
      message: `La durée (${data.durationMin} min) ne correspond pas au créneau ${data.startTime}–${data.endTime} (${expectedDuration} min).`,
    });
  }
});

export type ValidatedSessionInput = z.infer<typeof sessionInputSchema>;

export interface SessionValidationError {
  field: string;
  message: string;
}

export type SessionParseResult =
  | { success: true; data: SurfSessionInput }
  | { success: false; errors: SessionValidationError[] };

export function formatSessionZodError(error: z.ZodError): SessionValidationError[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'session',
    message: issue.message,
  }));
}

function normalizeNotes(input: ValidatedSessionInput): SurfSessionInput {
  const { notes, ...rest } = input;
  if (notes !== undefined && notes.length > 0) {
    return { ...rest, notes };
  }
  return rest;
}

export function parseSessionInput(raw: unknown): SessionParseResult {
  const result = sessionInputSchema.safeParse(raw);
  if (!result.success) {
    return { success: false, errors: formatSessionZodError(result.error) };
  }
  return { success: true, data: normalizeNotes(result.data) };
}
