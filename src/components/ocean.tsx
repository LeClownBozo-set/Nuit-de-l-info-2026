import type { ReactNode } from 'react';

/*
 * Vagues reprises de « Simple CSS Waves » (Goodkatz, licence MIT, https://github.com/SayanBarcha/Simple-Waves) :
 * une même forme de vague dessinée quatre fois, trois copies translucides et une pleine, qui glissent chacune
 * à sa vitesse (classes .waves et .wave-layer dans globals.css). La plage (couleur du fond) monte dans l'eau profonde.
 */
const WAVE = 'M-160 44c30 0 58-18 88-18s 58 18 88 18 58-18 88-18 58 18 88 18 v44h-352z';
const LAYERS = [
  { y: 0, opacity: 0.7, delay: '-2s', duration: '7s' },
  { y: 3, opacity: 0.5, delay: '-3s', duration: '10s' },
  { y: 5, opacity: 0.3, delay: '-4s', duration: '13s' },
  { y: 7, opacity: 1, delay: '-5s', duration: '20s' },
];

/** Rivage animé entre l'eau profonde et la plage ; retourné en pied de page. */
export function Shoreline({ flip = false }: Readonly<{ flip?: boolean }>) {
  return (
    <div aria-hidden="true" className={`bg-[var(--deep)] text-[var(--background)] ${flip ? '-scale-y-100' : ''}`}>
      <svg className="waves" viewBox="0 24 150 28" preserveAspectRatio="none" shapeRendering="auto">
        {LAYERS.map((layer) => (
          <g key={layer.y} transform={`translate(48 ${layer.y})`}>
            <path
              className="wave-layer"
              d={WAVE}
              fill="currentColor"
              fillOpacity={layer.opacity}
              style={{ animationDelay: layer.delay, animationDuration: layer.duration }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Bandeau d'eau profonde en pleine largeur, qui se termine par le rivage. */
export function OceanBand({ children, className = '' }: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <div className="-mt-8 ml-[calc(50%-50vw)] w-screen">
      <div className={`ocean ${className}`}>
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-6">{children}</div>
      </div>
      <Shoreline />
    </div>
  );
}
