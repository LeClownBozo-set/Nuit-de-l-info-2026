import Link from 'next/link';
import { Icon, type IconName } from '@/components/icons';
import { priceLabel } from './indicators';
import { ProductImage } from './ProductImage';
import { selectProfile } from './profiles';
import type { CatalogProduct } from './types';

/** Pictogramme des fiches sans photo : la combinaison va à l'eau, la crème solaire y finit. */
function placeholderIcon(product: CatalogProduct): IconName {
  if (product.wetsuit) return 'waves';
  if (product.sunscreen) return 'drop';
  return 'pin';
}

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
          className="ocean flex aspect-square flex-col items-center justify-center gap-3 rounded-lg p-4 text-center text-sm text-[var(--mute)]"
        >
          <Icon name={placeholderIcon(product)} size={72} className="text-[var(--sea)]" />
          {product.nature}
        </span>
      )}
      <span className="text-xs text-[var(--mute)]">{profile.name}</span>
      <span className="font-head text-lg font-extrabold">{product.name}</span>
      <span className="mt-auto text-sm">{priceLabel(product)}</span>
    </Link>
  );
}
