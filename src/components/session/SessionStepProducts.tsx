'use client';

import { PRODUCT_LABELS } from '@/lib/labels';
import { PRODUCTS, type Product } from '@/lib/types';
import { toggleArrayItem } from '@/lib/validation/draft';
import { PRODUCT_ICONS } from './constants';

interface SessionStepProductsProps {
  products: readonly Product[];
  onChange: (nextProducts: Product[]) => void;
}

export function SessionStepProducts({ products, onChange }: Readonly<SessionStepProductsProps>) {
  const noneSelected = products.length === 0;

  return (
    <div className="space-y-4">
      <button
        type="button"
        aria-pressed={noneSelected}
        onClick={() => onChange([])}
        className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
          noneSelected
            ? 'border-[var(--ok)] bg-[var(--ok)] text-white'
            : 'border-[var(--line)] bg-[var(--background)] hover:border-[var(--ok)]'
        }`}
      >
        <span aria-hidden="true">✓</span>
        <span>Aucun de ces produits aujourd’hui</span>
      </button>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-label="Produits utilisés">
        {PRODUCTS.map((product) => {
          const selected = products.includes(product);
          return (
            <button
              key={product}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(toggleArrayItem(products, product))}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-3 py-2.5 text-center text-sm font-bold transition ${
                selected
                  ? 'border-[var(--sea)] bg-[var(--sea)] text-white shadow-sm'
                  : 'border-[var(--line)] bg-[var(--background)] hover:border-[var(--sea)]'
              }`}
            >
              <span aria-hidden="true" className="text-xl">
                {PRODUCT_ICONS[product]}
              </span>
              <span>{PRODUCT_LABELS[product]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
