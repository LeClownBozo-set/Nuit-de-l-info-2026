'use client';

import { playCasinoSound, setSoundEnabled } from '@/lib/casino/sound';
import { notifyCasinoChange, useCasinoState } from '@/lib/casino/useCasinoStore';

interface SoundToggleProps {
  className?: string;
}

export function SoundToggle({ className = '' }: Readonly<SoundToggleProps>) {
  const state = useCasinoState();
  const enabled = state.soundEnabled;

  function handleToggle() {
    const next = setSoundEnabled(!enabled);
    notifyCasinoChange();
    if (next) {
      playCasinoSound('chips');
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={enabled}
      className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 py-2 text-sm font-medium transition hover:border-[var(--sea)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sea)] ${className}`}
    >
      <span aria-hidden="true">{enabled ? '🔊' : '🔇'}</span>
      <span>{enabled ? 'Sons activés' : 'Sons coupés'}</span>
    </button>
  );
}
