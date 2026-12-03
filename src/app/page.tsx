import Link from 'next/link';
import { listSpots } from '@/lib/data';

export default async function HomePage() {
  const spots = await listSpots();
  return (
    <section>
      <h1 className="text-4xl font-extrabold">Où surfer aujourd&apos;hui ?</h1>
      <p className="mt-2 text-[var(--mute)]">Houle, marée, vent et qualité de l&apos;eau, spot par spot.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {spots.map((spot) => (
          <li key={spot.id}>
            <Link
              href={`/spots/${spot.id}`}
              className="block rounded-lg border border-[var(--line)] p-4 hover:border-[var(--sea)]"
            >
              <span className="font-display text-lg font-extrabold">{spot.name}</span>
              <span className="block text-sm text-[var(--mute)]">{spot.city}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
