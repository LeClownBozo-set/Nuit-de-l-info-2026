import type { ProductReview } from './types';

const LEVEL_LABELS = { debutant: 'débute', confirme: 'pratique régulièrement' } as const;

export function ReviewList({ reviews }: Readonly<{ reviews: ProductReview[] }>) {
  return (
    <ul className="grid gap-3">
      {reviews.map((review) => (
        <li key={`${review.author}-${review.usage}`} className="rounded-lg border border-[var(--line)] p-4">
          <p className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold">
              {review.author}, {LEVEL_LABELS[review.level]} · {review.usage}
            </span>
            <span className="font-display font-extrabold">{review.rating}/5</span>
          </p>
          <p className="mt-1 text-[var(--mute)]">{review.text}</p>
        </li>
      ))}
    </ul>
  );
}
