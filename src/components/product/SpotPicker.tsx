import type { Spot } from '@/lib/types';

interface SpotPickerProps {
  spots: Spot[];
  selectedId?: string;
  /** Page sur laquelle revenir avec ?spot= */
  action: string;
  label?: string;
}

/** Formulaire GET sans JavaScript : le spot choisi passe dans l'URL et la fiche s'adapte côté serveur. */
export function SpotPicker({ spots, selectedId, action, label = 'Mon spot' }: Readonly<SpotPickerProps>) {
  return (
    <form method="get" action={action} className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col text-sm font-semibold">
        {label}
        <select
          name="spot"
          defaultValue={selectedId ?? ''}
          className="mt-1 min-h-11 rounded-md border border-[var(--line)] bg-[var(--background)] px-3 font-normal"
        >
          <option value="">Choisir un spot</option>
          {spots.map((spot) => (
            <option key={spot.id} value={spot.id}>
              {spot.name}, {spot.city}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="min-h-11 rounded-md bg-[var(--sea)] px-4 font-semibold text-[var(--on-accent)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Adapter la fiche
      </button>
    </form>
  );
}
