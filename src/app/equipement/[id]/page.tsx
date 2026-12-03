import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildIndicators } from '@/components/product/indicators';
import { ProductPage } from '@/components/product/ProductPage';
import { selectProfile } from '@/components/product/profiles';
import { ReadingPreferences } from '@/components/product/ReadingPreferences';
import { ReviewList } from '@/components/product/ReviewList';
import { loadSpotContext, spotParam, withSpot } from '@/components/product/spot-context';
import { getProduct } from '@/data/products';
import { listSpots } from '@/lib/data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/equipement/[id]'>): Promise<Metadata> {
  const product = getProduct((await params).id);
  return product ? { title: product.name, description: product.catchline } : {};
}

export default async function ProductRoute({ params, searchParams }: PageProps<'/equipement/[id]'>) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const product = getProduct(id);
  if (!product) notFound();

  const [spots, spotContext] = await Promise.all([listSpots(), loadSpotContext(product, spotParam(query.spot))]);
  const { profile, reason } = selectProfile(product);
  const path = `/equipement/${product.id}`;

  return (
    <ReadingPreferences>
      <ProductPage
        product={product}
        profile={profile}
        reason={reason}
        indicators={buildIndicators(product, profile, { thickness: spotContext?.thickness })}
        spotContext={spotContext}
        spots={spots}
        path={path}
        catalogHref={withSpot('/equipement', spotContext?.spot.id)}
        reviews={<ReviewList reviews={product.reviews} />}
      />
    </ReadingPreferences>
  );
}
