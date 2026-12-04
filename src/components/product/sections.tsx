import type { ReactNode } from 'react';
import type { Spot } from '@/lib/types';
import { AskProduct } from './AskProduct';
import { formatPrice } from './indicators';
import type { ProductProfile, SectionId } from './profiles';
import type { SpotContext } from './spot-context';
import { digestWithoutAi, usagesOf } from './reviews';
import { ReviewsPanel } from './ReviewsPanel';
import { SpotPicker } from './SpotPicker';
import type { CatalogProduct, LabelledText, ProductVariant } from './types';

export interface SectionProps {
  product: CatalogProduct;
  profile: ProductProfile;
  spotContext: SpotContext | null;
  spots: Spot[];
  /** URL de la fiche, pour les formulaires de choix du spot */
  path: string;
}

const CARD = 'rounded-lg border border-[var(--line)] p-4';

function LabelledList({ items }: Readonly<{ items: LabelledText[] }>) {
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className={CARD}>
          <dt className="font-semibold">{item.label}</dt>
          <dd className="mt-1 whitespace-pre-line text-[var(--mute)]">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

function VariantRow({ variant, highlight }: Readonly<{ variant: ProductVariant; highlight: string | null }>) {
  return (
    <li className={`${CARD} ${highlight ? 'border-[var(--sea)] bg-[var(--foam)]' : ''}`}>
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        {variant.color && (
          <span
            aria-hidden="true"
            className="inline-block size-4 rounded-full border border-[var(--line)]"
            style={{ backgroundColor: variant.color.hex }}
          />
        )}
        {variant.label}
        {highlight && <span className="rounded-full bg-[var(--sea)] px-2 py-0.5 text-xs text-[var(--on-accent)]">{highlight}</span>}
      </p>
      <ul className="mt-2 flex flex-wrap gap-2 text-sm">
        {variant.sizes.map((size) => (
          <li
            key={size.label}
            className={`rounded-md border px-2 py-1 ${size.available ? 'border-[var(--line)]' : 'border-dashed border-[var(--line)] text-[var(--mute)] line-through'}`}
          >
            {size.label} · {formatPrice(size.price)}
            <span className="sr-only">{size.available ? ', disponible' : ', épuisé'}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}

function QuickBuy({ product, spotContext }: Readonly<SectionProps>) {
  const advised = spotContext?.thickness?.thickness?.variantId;
  return (
    <>
      <ul className="grid grid-cols-1 gap-3">
        {product.variants.map((variant) => (
          <VariantRow
            key={variant.id}
            variant={variant}
            highlight={variant.id === advised ? `Conseillée pour ${spotContext?.spot.name}` : null}
          />
        ))}
      </ul>
      {product.sourceUrl ? (
        <a
          href={product.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block font-semibold text-[var(--sea)] underline"
        >
          Voir l’article sur decathlon.fr<span className="sr-only"> (nouvel onglet)</span>
        </a>
      ) : (
        <p className="mt-3 text-sm text-[var(--mute)]">Fiche d’exemple : cet article n’est pas en vente.</p>
      )}
    </>
  );
}

function SizeGuide({ product }: Readonly<SectionProps>) {
  const chart = product.sizeChart;
  if (!chart) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-left text-sm">
        <thead>
          <tr className="border-b-2 border-[var(--line)]">
            {chart.columns.map((column) => (
              <th key={column} scope="col" className="px-3 py-2">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map(([size, ...cells]) => (
            <tr key={size} className="border-b border-[var(--line)]">
              <th scope="row" className="px-3 py-2">
                {size}
              </th>
              {cells.map((cell, i) => (
                <td key={chart.columns[i + 1]} className="px-3 py-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Specs({ product }: Readonly<SectionProps>) {
  const facts: LabelledText[] = [
    ...product.attributes,
    ...(product.guarantee ? [{ label: 'Garantie', text: product.guarantee }] : []),
  ];
  return (
    <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.label} className="flex justify-between gap-4 border-b border-[var(--line)] py-2">
          <dt className="font-semibold">{fact.label}</dt>
          <dd className="text-right text-[var(--mute)]">{fact.text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Features({ product }: Readonly<SectionProps>) {
  return (
    <div className="grid grid-cols-1 gap-2">
      {product.features.map((feature) => (
        <details key={feature.label} className={CARD}>
          <summary className="cursor-pointer font-semibold">{feature.label}</summary>
          <p className="mt-2 whitespace-pre-line text-[var(--mute)]">{feature.text}</p>
        </details>
      ))}
    </div>
  );
}

function Thickness({ product, spotContext, spots, path }: Readonly<SectionProps>) {
  const spec = product.wetsuit;
  if (!spec) return null;
  const advice = spotContext?.thickness;
  return (
    <div className="grid grid-cols-1 gap-4">
      {advice ? (
        <p className="rounded-lg bg-[var(--foam)] p-4 text-lg font-semibold">
          {spotContext.spot.name} · {advice.message}
        </p>
      ) : (
        <div className={CARD}>
          <p className="mb-3">
            {spotContext
              ? `Température de l’eau indisponible pour ${spotContext.spot.name}.`
              : 'Choisissez votre spot : la fiche conseille l’épaisseur selon la température de l’eau du jour.'}
          </p>
          <SpotPicker spots={spots} selectedId={spotContext?.spot.id} action={path} />
        </div>
      )}
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">Épaisseur selon la température de l’eau</caption>
        <thead>
          <tr className="border-b-2 border-[var(--line)]">
            <th scope="col" className="px-3 py-2">
              Épaisseur
            </th>
            <th scope="col" className="px-3 py-2">
              Eau entre
            </th>
          </tr>
        </thead>
        <tbody>
          {spec.thicknesses.map((t) => (
            <tr
              key={t.label}
              className={`border-b border-[var(--line)] ${advice?.thickness?.label === t.label ? 'bg-[var(--foam)] font-semibold' : ''}`}
            >
              <th scope="row" className="px-3 py-2">
                {t.label} mm
              </th>
              <td className="px-3 py-2">
                {t.minSeaTempC} et {t.maxSeaTempC} °C
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SunscreenShare({ spotContext }: Readonly<{ spotContext: SpotContext }>) {
  const share = spotContext.sunscreenShare;
  const name = spotContext.spot.name;
  if (!share) return <>Aucune fiche post-session à {name} pour l’instant.</>;
  if (share.count === 0) {
    return (
      <>
        À {name}, aucune des {share.total} fiches post-session ne déclare de crème solaire. Si vous en mettez une,
        voici une alternative à filtres minéraux.
      </>
    );
  }
  return (
    <>
      À {name}, <strong>{share.percent} %</strong> des {share.total} fiches post-session déclarent une crème solaire.
      Voici une alternative à filtres minéraux.
    </>
  );
}

function Impact({ product, spotContext, spots, path }: Readonly<SectionProps>) {
  const spec = product.sunscreen;
  if (!spec) return null;
  return (
    <div className="grid grid-cols-1 gap-4">
      {spotContext ? (
        <p className="rounded-lg bg-[var(--foam)] p-4 text-lg">
          <SunscreenShare spotContext={spotContext} />
        </p>
      ) : (
        <div className={CARD}>
          <p className="mb-3">Choisissez votre spot pour voir combien de surfeurs y déclarent une crème solaire.</p>
          <SpotPicker spots={spots} action={path} />
        </div>
      )}
      <ul className="grid grid-cols-1 list-disc gap-2 pl-5">
        {spec.waterImpact.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className={CARD}>
          <dt className="font-semibold">Filtres utilisés</dt>
          <dd className="mt-1 text-[var(--mute)]">{spec.filters.join(', ')}</dd>
        </div>
        <div className={CARD}>
          <dt className="font-semibold">Absents de la formule</dt>
          <dd className="mt-1 text-[var(--mute)]">{spec.without.join(', ')}</dd>
        </div>
      </dl>
    </div>
  );
}

function SimpleList({ items }: Readonly<{ items: string[] }>) {
  return (
    <ul className="grid grid-cols-1 list-disc gap-1 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** Contenu de chaque section ; null quand l'article n'a pas la donnée (la section n'est alors pas affichée). */
export const SECTION_RENDERERS: Record<SectionId, (props: SectionProps) => ReactNode> = {
  'quick-buy': (props) => <QuickBuy {...props} />,
  'size-guide': (props) => (props.product.sizeChart ? <SizeGuide {...props} /> : null),
  benefits: ({ product }) => (product.benefits.length > 0 ? <LabelledList items={product.benefits} /> : null),
  features: (props) => (props.product.features.length > 0 ? <Features {...props} /> : null),
  specs: (props) => <Specs {...props} />,
  thickness: (props) => (props.product.wetsuit ? <Thickness {...props} /> : null),
  impact: (props) => (props.product.sunscreen ? <Impact {...props} /> : null),
  composition: ({ product }) => (product.composition ? <p>{product.composition}</p> : null),
  reviews: ({ product }) =>
    product.reviews.length > 0 ? (
      <ReviewsPanel
        productId={product.id}
        usages={usagesOf(product)}
        initial={digestWithoutAi(product, { level: 'debutant' })}
      />
    ) : null,
  ask: ({ product, profile }) => <AskProduct productId={product.id} example={profile.askExample} />,
  care: ({ product }) => (product.care.length > 0 ? <SimpleList items={product.care} /> : null),
};
