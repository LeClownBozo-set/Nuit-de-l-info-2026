'use client';

import Image, { type ImageLoaderProps } from 'next/image';
import { resizedImage } from './decathlon';

/** Le CDN Decathlon redimensionne lui-même : next/image génère le srcset, sans passer par l'optimiseur Next. */
const decathlonLoader = ({ src, width }: ImageLoaderProps) => resizedImage(src, width);

interface ProductImageProps {
  src: string;
  alt: string;
  sizes: string;
  preload?: boolean;
}

export function ProductImage({ src, alt, sizes, preload = false }: Readonly<ProductImageProps>) {
  return (
    <Image
      loader={decathlonLoader}
      src={src}
      alt={alt}
      width={600}
      height={600}
      sizes={sizes}
      preload={preload}
      className="aspect-square h-auto w-full rounded-lg bg-white object-contain"
    />
  );
}
