import type { ReactNode } from 'react';
import { buildWavePath } from '@/lib/conditions/wave';

const WIDTH = 1440;
const FRONT = buildWavePath(WIDTH, 120, 10, 18);
const BACK = buildWavePath(WIDTH, 180, 8, 24);

/** Bord de vagues entre l'eau profonde et la plage ; deux houles décalées qui glissent lentement. */
export function Shoreline({ flip = false }: Readonly<{ flip?: boolean }>) {
  return (
    <div aria-hidden="true" className={`relative h-9 overflow-hidden text-[var(--deep)] ${flip ? '-scale-y-100' : ''}`}>
      <svg
        viewBox={`0 0 ${WIDTH} 36`}
        preserveAspectRatio="none"
        className="swell-slow absolute inset-y-0 left-0 h-full w-[200%] opacity-50"
      >
        <path d={BACK} fill="currentColor" />
      </svg>
      <svg viewBox={`0 0 ${WIDTH} 36`} preserveAspectRatio="none" className="swell absolute inset-y-0 left-0 h-full w-[200%]">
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
