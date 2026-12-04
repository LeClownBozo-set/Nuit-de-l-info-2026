'use client';

import Link from 'next/link';

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

/** Erreur inattendue dans une page : message clair et possibilité de réessayer. */
export default function ErrorPage({ retry }: Readonly<ErrorPageProps>) {
  return (
    <section role="alert" className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--foam)] p-6 text-center sm:p-10">
      <h1 className="text-3xl font-extrabold">La vague a fermé</h1>
      <p className="mt-3 text-[var(--mute)]">
        Une erreur inattendue s’est produite. Vos fiches déjà envoyées ne sont pas perdues.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-11 rounded-lg bg-[var(--sea)] px-5 py-2.5 font-bold text-[var(--on-accent)] hover:opacity-90"
        >
          Réessayer
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] px-5 py-2.5 font-bold">
          Retour aux spots
        </Link>
      </div>
    </section>
  );
}
