import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl py-10 text-center">
      <p className="text-sm font-semibold text-[var(--mute)]">Erreur 404</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Cette page n’existe pas</h1>
      <p className="mt-3 text-sm text-[var(--mute)]">
        Le lien est peut-être ancien ou mal recopié. Les spots et la fiche de session restent accessibles.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg bg-[var(--sea)] px-5 py-2.5 text-sm font-bold text-[var(--on-accent)] transition hover:opacity-90"
        >
          Voir les spots
        </Link>
        <Link
          href="/session/new"
          className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] bg-[var(--background)] px-5 py-2.5 text-sm font-bold transition hover:border-[var(--sea)]"
        >
          Remplir une fiche
        </Link>
      </div>
    </section>
  );
}
