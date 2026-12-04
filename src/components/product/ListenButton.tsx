'use client';

import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';
import { readAloud } from './reading';

const noSubscription = () => () => {};
const hasSpeech = () => 'speechSynthesis' in window;

interface ListenButtonProps {
  /** Zone dont le texte visible est lu (en lecture simplifiée, les sections masquées ne sont pas lues). */
  target: RefObject<HTMLElement | null>;
  className: string;
}

/** Synthèse audio de la fiche (niveau 3) : lit le texte affiché avec la voix française du navigateur. */
export function ListenButton({ target, className }: Readonly<ListenButtonProps>) {
  const supported = useSyncExternalStore(noSubscription, hasSpeech, () => false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  if (!supported) return null;

  const toggle = () => {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const port = {
      cancel: () => synth.cancel(),
      speak: (chunk: string, onEnd?: () => void) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = 'fr-FR';
        if (onEnd) utterance.onend = onEnd;
        synth.speak(utterance);
      },
    };
    const text = target.current?.querySelector('article')?.innerText ?? '';
    setSpeaking(readAloud(port, text, () => setSpeaking(false)));
  };

  return (
    <button type="button" aria-pressed={speaking} onClick={toggle} className={className}>
      {speaking ? 'Arrêter la lecture' : 'Écouter la fiche'}
    </button>
  );
}
