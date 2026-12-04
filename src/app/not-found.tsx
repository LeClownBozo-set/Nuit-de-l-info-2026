import Link from 'next/link';

/** 404 au thème du casino Line-up (bonus CGI), dans le style sobre du reste du site. */
export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl py-10 text-center">
      <p className="text-sm font-semibold text-[var(--mute)]">Erreur 404 · Table fermée</p>
      <h1 className="mt-2 font-head text-3xl font-extrabold sm:text-4xl">Rien ne va plus : cette vague n’existe pas</h1>
      <p className="mt-3 text-sm text-[var(--mute)]">
        La bille est tombée hors du tapis, ou ce banc de sable a bougé avec la marée. Le lien est peut-être ancien ou mal
        recopié : remettez vos jetons en jeu sur un spot, ou gagnez-en en remplissant une fiche.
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
        <Link
          href="/collection"
          className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] bg-[var(--background)] px-5 py-2.5 text-sm font-bold transition hover:border-[var(--sea)]"
        >
          Ma collection de cartes
        </Link>
      </div>
    </section>
  );
}
