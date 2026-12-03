import Link from 'next/link';

/** Lien à placer sur la page d'un spot : ouvre le catalogue Équipement adapté à ce spot. */
export function SpotGearLink({ spotId }: Readonly<{ spotId: string }>) {
  return (
    <Link
      href={`/equipement?spot=${encodeURIComponent(spotId)}`}
      className="block rounded-lg border border-[var(--line)] p-4 hover:border-[var(--sea)]"
    >
      <span className="font-display text-lg font-extrabold">Équipement et protection du milieu</span>
      <span className="block text-sm text-[var(--mute)]">
        Épaisseur de combinaison selon l’eau du jour, crème solaire qui abîme moins la mer.
      </span>
    </Link>
  );
}
