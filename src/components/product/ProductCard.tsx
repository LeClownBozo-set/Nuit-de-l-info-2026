import Link from 'next/link';
import { priceLabel } from './indicators';
import { ProductImage } from './ProductImage';
import { selectProfile } from './profiles';
import type { CatalogProduct } from './types';

export function ProductCard({ product, href }: Readonly<{ product: CatalogProduct; href: string }>) {
  const image = product.variants.find((v) => v.image)?.image;
  const { profile } = selectProfile(product);
  return (
    <Link
      href={href}
      className="flex h-full flex-col gap-3 rounded-lg border border-[var(--line)] p-4 hover:border-[var(--sea)] focus-visible:border-[var(--sea)]"
    >
      {image ? (
        <ProductImage src={image} alt="" sizes="(min-width: 640px) 45vw, 100vw" />
      ) : (
        <span
          aria-hidden="true"
          className="flex aspect-square items-center justify-center rounded-lg bg-[var(--foam)] p-4 text-center font-display text-2xl font-extrabold text-[var(--sea)]"
        >
          {product.nature}
        </span>
      )}
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--mute)]">{profile.name}</span>
      <span className="font-display text-lg font-extrabold">{product.name}</span>
      <span className="mt-auto text-sm">{priceLabel(product)}</span>
    </Link>
  );
}
