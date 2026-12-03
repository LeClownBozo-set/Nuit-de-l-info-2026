import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--foam)] p-6 text-center sm:p-10">
      <p className="text-xs font-bold uppercase tracking-widest text-[var(--coral)]">Erreur 404 · Table fermée</p>
      <div aria-hidden="true" className="mt-4 text-5xl">
        🎡🌊
      </div>
      <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
        Rien ne va plus : cette vague n’existe pas
      </h1>
      <p className="mt-3 text-sm text-[var(--mute)]">
        La bille est tombée hors du tapis ou ce banc de sable s’est déplacé avec la marée. Remettez vos
        jetons en jeu sur les spots actifs ou tournez la roulette du jour.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg bg-[var(--sea)] px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
        >
          Retour aux spots
        </Link>
        <Link
          href="/collection"
          className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] bg-[var(--background)] px-5 py-2.5 text-sm font-bold transition hover:border-[var(--sea)]"
        >
          Roulette &amp; collection
        </Link>
        <Link
          href="/session/new"
          className="inline-flex min-h-11 items-center rounded-lg bg-[var(--coral)] px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
        >
          Faites vos jeux · Débriefer
        </Link>
      </div>
    </section>
  );
}
