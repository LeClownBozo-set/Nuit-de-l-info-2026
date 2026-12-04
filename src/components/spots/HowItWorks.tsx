import Link from 'next/link';
import { Icon, type IconName } from '@/components/icons';

const STEPS: { icon: IconName; title: string; text: string; href: string; link: string }[] = [
  {
    icon: 'waves',
    title: 'Avant la session',
    text: 'Houle, vent, marée, fond et qualité de l’eau de chaque spot, au même endroit.',
    href: '#spots',
    link: 'Voir les spots',
  },
  {
    icon: 'form',
    title: 'En sortant de l’eau',
    text: 'Une fiche de 30 secondes : durée, monde à l’eau, produits, déchets, symptômes.',
    href: '/session/new',
    link: 'Remplir une fiche',
  },
  {
    icon: 'chart',
    title: 'Toute l’année',
    text: 'Surfrider reçoit ces données, même hors de la saison officielle de surveillance.',
    href: '/dashboard',
    link: 'Voir les données',
  },
];

/** Les trois temps de l'appli, pour comprendre à quoi elle sert dès l'arrivée. */
export function HowItWorks() {
  return (
    <ol className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
      {STEPS.map((step, index) => (
        <li key={step.title} className="flex gap-3 bg-[var(--background)] p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--foam)] text-[var(--sea)]">
            <Icon name={step.icon} size={22} />
          </span>
          <div className="text-sm">
            <p className="font-semibold">
              <span className="text-[var(--mute)]">{index + 1}. </span>
              {step.title}
            </p>
            <p className="mt-0.5 text-[var(--mute)]">{step.text}</p>
            <Link href={step.href} className="mt-1 inline-block font-semibold text-[var(--sea)] underline-offset-2 hover:underline">
              {step.link}
            </Link>
          </div>
        </li>
      ))}
    </ol>
  );
}
