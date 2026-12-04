import { PRACTICE_LABELS } from '@/lib/labels';
import { PRACTICES, type SessionFilter, type Spot } from '@/lib/types';

interface FiltersProps {
  filter: SessionFilter;
  spots: Spot[];
}

const FIELD = 'mt-1 w-full rounded-md border border-[var(--line)] bg-[var(--background)] p-2';

/** Filtres en GET : la page reste partageable par URL et fonctionne sans JavaScript. */
export function Filters({ filter, spots }: Readonly<FiltersProps>) {
  const cities = [...new Set(spots.map((s) => s.city))].sort((a, b) => a.localeCompare(b, 'fr'));
  return (
    <form method="get" className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--line)] p-3 sm:grid-cols-6" aria-label="Filtrer les données">
      <label className="text-sm">
        Zone / ville
        <select name="city" defaultValue={filter.city ?? ''} className={FIELD}>
          <option value="">Toutes</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Spot
        <select name="spotId" defaultValue={filter.spotId ?? ''} className={FIELD}>
          <option value="">Tous</option>
          {spots.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.city})
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Pratique
        <select name="practice" defaultValue={filter.practice ?? ''} className={FIELD}>
          <option value="">Toutes</option>
          {PRACTICES.map((p) => (
            <option key={p} value={p}>
              {PRACTICE_LABELS[p]}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Du
        <input type="date" name="from" defaultValue={filter.from} className={FIELD} />
      </label>
      <label className="text-sm">
        Au
        <input type="date" name="to" defaultValue={filter.to} className={FIELD} />
      </label>
      <div className="col-span-2 flex items-end gap-2 sm:col-span-1">
        <button type="submit" className="flex-1 rounded-md bg-[var(--sea)] p-2 font-semibold text-[var(--on-accent)]">
          Filtrer
        </button>
        <a href="/dashboard" className="p-2 text-sm underline">
          Effacer
        </a>
      </div>
    </form>
  );
}
