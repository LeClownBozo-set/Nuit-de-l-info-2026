import { askGeminiJson } from '@/lib/ai';
import type { Tone } from './profiles';
import type { CatalogProduct, ProductReview, ReaderLevel } from './types';

export interface Reader {
  level: ReaderLevel;
  usage?: string;
}

export interface ReviewDigest {
  summary: string;
  pros: string[];
  cons: string[];
  reviews: ProductReview[];
  source: 'ia' | 'regles';
}

const LEVEL_TEXT: Record<ReaderLevel, string> = { debutant: 'débutent', confirme: 'pratiquent régulièrement' };
const TONE_TEXT: Record<Tone, string> = {
  simple: 'simple et direct',
  expert: 'technique et précis',
  pratique: 'pratique, orienté conseil',
  engage: 'engagé pour la protection du milieu, sans moraliser',
};
const MAX_POINTS = 3;

export function usagesOf(product: CatalogProduct): string[] {
  return [...new Set(product.reviews.map((r) => r.usage))];
}

function relevance(review: ProductReview, reader: Reader): number {
  return (review.level === reader.level ? 2 : 0) + (reader.usage && review.usage === reader.usage ? 3 : 0);
}

/** Tri sans IA : avis du même niveau et du même usage d'abord, puis par note. */
export function rankReviews(reviews: ProductReview[], reader: Reader): ProductReview[] {
  return [...reviews].sort((a, b) => relevance(b, reader) - relevance(a, reader) || b.rating - a.rating);
}

const firstSentence = (text: string) => text.split(/(?<=[.!?])\s/)[0];
const average = (reviews: ProductReview[]) =>
  (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toLocaleString('fr-FR', {
    maximumFractionDigits: 1,
  });

export function digestWithoutAi(product: CatalogProduct, reader: Reader): ReviewDigest {
  const ranked = rankReviews(product.reviews, reader);
  const matching = ranked.filter((r) => r.level === reader.level && (!reader.usage || r.usage === reader.usage));
  const base = matching.length > 0 ? matching : ranked;
  const who = `${LEVEL_TEXT[reader.level]}${reader.usage ? ` (${reader.usage})` : ''}`;
  const summary =
    matching.length > 0
      ? `${matching.length} avis de personnes qui ${who} : ${average(matching)}/5 en moyenne.`
      : `Aucun avis de personnes qui ${who}. Moyenne de tous les avis : ${average(ranked)}/5.`;
  return {
    summary,
    pros: base.filter((r) => r.rating >= 4).map((r) => firstSentence(r.text)).slice(0, MAX_POINTS),
    cons: base.filter((r) => r.rating <= 3).map((r) => firstSentence(r.text)).slice(0, MAX_POINTS),
    reviews: ranked,
    source: 'regles',
  };
}

interface AiDigest {
  summary: string;
  pros: string[];
  cons: string[];
  order: number[];
}

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

function isAiDigest(value: unknown): value is AiDigest {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.summary === 'string' &&
    isStringList(v.pros) &&
    isStringList(v.cons) &&
    Array.isArray(v.order) &&
    v.order.every(Number.isInteger)
  );
}

/** Applique l'ordre proposé par l'IA en ignorant les index invalides ; les avis oubliés gardent l'ordre sans IA. */
function orderReviews(order: number[], reviews: ProductReview[], fallback: ProductReview[]): ProductReview[] {
  const picked = [...new Set(order)].filter((i) => i >= 0 && i < reviews.length).map((i) => reviews[i]);
  return [...picked, ...fallback.filter((r) => !picked.includes(r))];
}

function buildPrompt(product: CatalogProduct, reader: Reader, tone: Tone): string {
  const reviews = product.reviews
    .map((r, i) => `[${i}] niveau ${r.level}, usage ${r.usage}, note ${r.rating}/5 : ${r.text}`)
    .join('\n');
  return [
    `Article : ${product.name} (${product.nature}).`,
    `Lecteur : niveau ${reader.level}, usage ${reader.usage ?? 'non précisé'}.`,
    `Avis :\n${reviews}`,
    `Réponds en JSON : {"summary": deux phrases au plus pour ce lecteur, ton ${TONE_TEXT[tone]}, "pros": ${MAX_POINTS} points forts au plus, "cons": ${MAX_POINTS} points faibles au plus, "order": index des avis du plus utile au moins utile pour ce lecteur}.`,
    'Uniquement ce que disent les avis, rien d’inventé. En français.',
  ].join('\n\n');
}

/** Le résultat ne dépend que de l'article et du lecteur : on ne redemande pas à l'IA ce qu'elle a déjà résumé. */
const cache = new Map<string, ReviewDigest>();

export function clearReviewCache(): void {
  cache.clear();
}

export async function digestReviews(product: CatalogProduct, reader: Reader, tone: Tone): Promise<ReviewDigest> {
  const key = `${product.id}|${reader.level}|${reader.usage ?? ''}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const fallback = digestWithoutAi(product, reader);
  const ai = await askGeminiJson<unknown>(buildPrompt(product, reader, tone));
  if (!isAiDigest(ai)) return fallback;

  const digest: ReviewDigest = {
    summary: ai.summary,
    pros: ai.pros.slice(0, MAX_POINTS),
    cons: ai.cons.slice(0, MAX_POINTS),
    reviews: orderReviews(ai.order, product.reviews, fallback.reviews),
    source: 'ia',
  };
  cache.set(key, digest);
  return digest;
}
