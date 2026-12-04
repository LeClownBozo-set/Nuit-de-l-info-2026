import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { ProductCard } from '@/components/product/ProductCard';
import { spotParam, withSpot } from '@/components/product/spot-context';
import { SpotPicker } from '@/components/product/SpotPicker';
import { PRODUCTS } from '@/data/products';
import { getSpot, listSpots } from '@/lib/data';

export const metadata: Metadata = { title: 'Équipement' };

export default async function EquipementPage({ searchParams }: PageProps<'/equipement'>) {
  const spotId = spotParam((await searchParams).spot);
  const [spots, spot] = await Promise.all([listSpots(), spotId ? getSpot(spotId) : undefined]);

  return (
    <section className="reveal-children grid gap-8">
      <PageHeader kicker="Équipement et protection du milieu" title="Le bon matériel">
        Chaque fiche s’adapte à l’article : achat rapide pour des chaussettes, fiche technique pour un vélo, épaisseur
        conseillée pour une combinaison, impact sur l’eau pour une crème solaire.
      </PageHeader>

      <div className="rounded-lg border border-[var(--line)] p-4">
        <p className="mb-3">
          {spot
            ? `Fiches adaptées à ${spot.name} (${spot.city}).`
            : 'Choisissez votre spot : les fiches tiennent compte de la température de l’eau et des fiches post-session.'}
        </p>
        <SpotPicker spots={spots} selectedId={spot?.id} action="/equipement" />
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PRODUCTS.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} href={withSpot(`/equipement/${product.id}`, spot?.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
