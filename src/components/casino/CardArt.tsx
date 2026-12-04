import type { CardCategory } from '@/lib/casino/cards';

/*
 * Illustrations des cartes, une scène par catégorie. Couleurs fixes : une carte est un objet imprimé,
 * elle garde le même aspect en mode clair et sombre.
 */

function SpotScene() {
  return (
    <>
      <rect width="160" height="110" fill="#f3d6a4" />
      <circle cx="118" cy="34" r="14" fill="#f7b267" />
      <path d="M0 52q20-8 40 0t40 0 40 0 40 0V110H0Z" fill="#2a7f9e" />
      <path d="M0 64q20-7 40 0t40 0 40 0 40 0V110H0Z" fill="#1f6f8b" />
      <path d="M0 64q20-7 40 0t40 0 40 0 40 0" fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="1.5" />
      <path d="M0 92q40-10 80-4t80-2V110H0Z" fill="#e9d4a7" />
    </>
  );
}

function SpeciesScene() {
  return (
    <>
      <rect width="160" height="110" fill="#0f4b63" />
      <path d="M20 0h18L10 110H-8ZM70 0h14L58 110H44ZM118 0h20l-30 110H90Z" fill="#ffffff" fillOpacity=".07" />
      <circle cx="30" cy="40" r="2.5" fill="none" stroke="#ffffff" strokeOpacity=".5" />
      <circle cx="36" cy="28" r="1.8" fill="none" stroke="#ffffff" strokeOpacity=".5" />
      <circle cx="132" cy="58" r="2.2" fill="none" stroke="#ffffff" strokeOpacity=".5" />
      <path d="M0 96q20-6 40-1t40 0 40-2 40 1V110H0Z" fill="#c8b58a" />
      <path d="M120 96c2-10 6-14 4-22M126 96c1-8 5-10 6-18" stroke="#2b6e45" strokeWidth="2.5" fill="none" />
    </>
  );
}

function PollutionScene() {
  return (
    <>
      <rect width="160" height="110" fill="#c9c3b2" />
      <path d="M0 40q20-6 40 0t40 0 40 0 40 0V110H0Z" fill="#4c5a52" />
      <path d="M10 52q30-8 60-2t60-1" stroke="#c27d00" strokeOpacity=".55" strokeWidth="6" fill="none" />
      <path d="M30 58q25-4 50 0t40-1" stroke="#7a3d8c" strokeOpacity=".3" strokeWidth="3" fill="none" />
      <rect x="22" y="70" width="8" height="4" rx="1" fill="#e0ddd3" transform="rotate(-12 26 72)" />
      <rect x="128" y="78" width="6" height="9" rx="1" fill="#d9d3c4" transform="rotate(18 131 82)" />
    </>
  );
}

const SCENES: Record<CardCategory, () => React.JSX.Element> = {
  spot: SpotScene,
  espece: SpeciesScene,
  pollution: PollutionScene,
};

export function CardArt({ category }: Readonly<{ category: CardCategory }>) {
  const Scene = SCENES[category];
  return (
    <svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 h-full w-full">
      <Scene />
    </svg>
  );
}
