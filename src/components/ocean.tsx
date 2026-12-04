import type { ReactNode } from 'react';
import { buildWavePath } from '@/lib/conditions/wave';

const WIDTH = 1440;
const HEIGHT = 64;
// Le point de contrôle d'une courbe q est à « amplitude » : la crête réelle monte de la moitié.
const FRONT = buildWavePath(WIDTH, 180, 30, 26);
const FOAM = buildWavePath(WIDTH, 240, 26, 36);

/** Rivage : la vague d'eau profonde et sa frange d'écume avancent dans le même sens, à deux vitesses. */
export function Shoreline({ flip = false }: Readonly<{ flip?: boolean }>) {
  return (
    <div aria-hidden="true" className={`relative h-12 overflow-hidden sm:h-16 text-[var(--deep)] ${flip ? '-scale-y-100' : ''}`}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="swell-slow absolute inset-y-0 left-0 h-full w-[200%] text-[var(--swell)]"
      >
        <path d={FOAM} fill="currentColor" />
      </svg>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="swell absolute inset-y-0 left-0 h-full w-[200%]">
        <path d={FRONT} fill="currentColor" />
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
