import Link from 'next/link';
import type { Indicator } from './indicators';
import { ProductImage } from './ProductImage';
import { sectionTitle, type SectionId } from './profiles';
import { SECTION_RENDERERS, type SectionProps } from './sections';

interface ProductPageProps extends SectionProps {
  reason: string;
  indicators: Indicator[];
  catalogHref: string;
}

/** En lecture simplifiée, on ne garde que le résumé FALC et les sections pratiques (tailles, prix, épaisseur). */
const EASY_HIDDEN = 'group-data-[easy=true]/reading:hidden';
const EASY_SECTIONS = new Set<SectionId>(['quick-buy', 'size-guide', 'thickness']);

const ORIGIN_LABELS = {
  decathlon: 'Données officielles Decathlon',
  'line-up': 'Fiche d’exemple rédigée par l’équipe',
} as const;

function ProductHeader({ product, profile, reason, indicators, spotContext }: Readonly<ProductPageProps>) {
  const image = product.variants.find((v) => v.image)?.image;
  return (
    <header className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,2fr)_3fr]">
      {image ? (
        <ProductImage src={image} alt={product.name} sizes="(min-width: 768px) 40vw, 100vw" preload />
      ) : (
        <div
          aria-hidden="true"
          className="flex aspect-square items-center justify-center rounded-lg bg-[var(--foam)] p-6 text-center break-words font-display text-3xl font-extrabold text-[var(--sea)] max-md:aspect-[3/1]"
        >
          {product.nature}
        </div>
      )}
      <div>
        <p className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full border border-[var(--line)] px-2 py-1">{ORIGIN_LABELS[product.origin]}</span>
          <span className="rounded-full bg-[var(--sea)] px-2 py-1 text-white">{profile.name}</span>
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{product.name}</h1>
        <p className="mt-1 text-sm text-[var(--mute)]">
          {product.brand} · {product.nature}
        </p>
        <p className={`mt-3 whitespace-pre-line ${EASY_HIDDEN}`}>{product.catchline}</p>

        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {indicators.map((indicator) => (
            <div key={indicator.id} className="rounded-lg bg-[var(--foam)] p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--mute)]">{indicator.label}</dt>
              <dd className="mt-1 font-display text-lg font-extrabold">{indicator.value}</dd>
            </div>
          ))}
        </dl>

        <a
          href={`#${profile.primaryAction.section}`}
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-[var(--sea)] px-5 font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {profile.primaryAction.label}
        </a>
        {spotContext && (
          <p className="mt-3 text-sm">
            Fiche adaptée à <strong>{spotContext.spot.name}</strong> ({spotContext.spot.city}).
          </p>
        )}
        <details className={`mt-3 text-sm text-[var(--mute)] ${EASY_HIDDEN}`}>
          <summary className="cursor-pointer">Pourquoi cette présentation ?</summary>
          <p className="mt-1">{reason}</p>
        </details>
      </div>
    </header>
  );
}

export function ProductPage(props: Readonly<ProductPageProps>) {
  const { product, profile, catalogHref } = props;
  return (
    <article className="grid grid-cols-1 gap-8">
      <nav aria-label="Fil d’Ariane" className="text-sm">
        <Link href={catalogHref} className="text-[var(--sea)] underline">
          Équipement
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <ProductHeader {...props} />

      <section
        aria-labelledby="easy-read"
        className="hidden rounded-lg border-2 border-[var(--sea)] p-4 text-lg group-data-[easy=true]/reading:grid"
      >
        <h2 id="easy-read" className="text-2xl font-extrabold">
          En bref, avec des mots simples
        </h2>
        <ul className="mt-3 grid gap-3">
          {product.easyRead.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="audience" className={`grid grid-cols-1 gap-2 ${EASY_HIDDEN}`}>
        <h2 id="audience" className="text-2xl font-extrabold">
          {profile.audienceTitle}
        </h2>
        <p className="first-letter:uppercase">{product.designedFor}</p>
        {product.sports.length > 0 && (
          <p className="text-sm text-[var(--mute)]">Pratiques : {product.sports.join(', ')}</p>
        )}
      </section>

      {product.warnings.length > 0 && (
        <aside className="rounded-lg border-l-4 border-[var(--warn)] bg-[var(--foam)] p-4" aria-label="Précautions">
          {product.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </aside>
      )}

      {profile.sections.map((id) => {
        const content = SECTION_RENDERERS[id](props);
        if (!content) return null;
        return (
          <section
            key={id}
            id={id}
            aria-labelledby={`${id}-title`}
            className={`grid grid-cols-1 scroll-mt-4 gap-3 ${EASY_SECTIONS.has(id) ? '' : EASY_HIDDEN}`}
          >
            <h2 id={`${id}-title`} className="text-2xl font-extrabold">
              {sectionTitle(profile, id)}
            </h2>
            {content}
          </section>
        );
      })}
    </article>
  );
}
