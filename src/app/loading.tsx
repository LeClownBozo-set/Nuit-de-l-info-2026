/** Affiché pendant le chargement d'une page serveur. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 py-12 text-[var(--mute)]">
      <span aria-hidden="true" className="size-3 animate-pulse rounded-full bg-[var(--sea)]" />
      Chargement des conditions…
    </div>
  );
}
