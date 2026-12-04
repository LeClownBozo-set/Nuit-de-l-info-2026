import { summarizeDraft } from '@/lib/validation/draftSummary';
import type { SessionDraft } from '@/lib/validation/draft';
import type { Spot } from '@/lib/types';

/** La fiche qui se remplit à côté du formulaire : on voit ce qui partira chez Surfrider. */
export function DraftSummary({ draft, spots }: Readonly<{ draft: SessionDraft; spots: readonly Spot[] }>) {
  const rows = summarizeDraft(draft, spots);
  return (
    <aside aria-label="Votre fiche en cours" className="space-y-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-2 lg:self-start">
      <div className="rounded-xl border border-[var(--line)] p-4">
        <p className="font-display text-xs tracking-wide text-[var(--mute)] uppercase">Votre fiche</p>
        <dl className="mt-3 divide-y divide-[var(--line)] text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 py-2">
              <dt className="shrink-0 text-[var(--mute)]">{row.label}</dt>
              <dd className={`text-right ${row.reached ? 'font-medium' : 'text-[var(--mute)]'}`}>
                {row.reached ? row.value : `étape ${row.step + 1}`}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="space-y-2 text-xs text-[var(--mute)]">
        <p>
          <strong className="text-[var(--foreground)]">Pourquoi ces questions ?</strong> La durée mesure votre
          exposition à l’eau. Le monde, les produits et les déchets aident à expliquer sa qualité. Les symptômes
          révèlent une pollution que les analyses d’été ne voient pas.
        </p>
        <p>Chaque fiche envoyée rapporte des jetons, davantage hors saison.</p>
      </div>
    </aside>
  );
}
