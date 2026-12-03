'use server';

import { z } from 'zod';
import { getProduct } from '@/data/products';
import { answerQuestion, type ProductAnswer } from './answer';
import { selectProfile } from './profiles';
import { digestReviews, usagesOf, type ReviewDigest } from './reviews';
import { READER_LEVELS } from './types';

/** Actions serveur de la fiche produit : la clé Gemini reste côté serveur. */

const digestInput = z.object({
  productId: z.string().max(80),
  level: z.enum(READER_LEVELS),
  usage: z.string().max(40).optional(),
});

export async function digestReviewsAction(input: unknown): Promise<ReviewDigest | null> {
  const parsed = digestInput.safeParse(input);
  if (!parsed.success) return null;
  const product = getProduct(parsed.data.productId);
  if (!product) return null;
  const { level, usage } = parsed.data;
  const knownUsage = usage && usagesOf(product).includes(usage) ? usage : undefined;
  return digestReviews(product, { level, usage: knownUsage }, selectProfile(product).profile.tone);
}

const questionInput = z.object({
  productId: z.string().max(80),
  question: z.string().trim().min(3).max(300),
});

export async function askProductAction(input: unknown): Promise<ProductAnswer | null> {
  const parsed = questionInput.safeParse(input);
  if (!parsed.success) return null;
  const product = getProduct(parsed.data.productId);
  return product ? answerQuestion(product, parsed.data.question) : null;
}
