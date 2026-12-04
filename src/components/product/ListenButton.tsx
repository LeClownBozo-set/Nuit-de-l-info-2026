'use client';

import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';
import { speechChunks } from './reading';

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
    synth.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const chunks = speechChunks(target.current?.querySelector('article')?.innerText ?? '');
    if (chunks.length === 0) return;
    chunks.forEach((chunk, i) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = 'fr-FR';
      if (i === chunks.length - 1) utterance.onend = () => setSpeaking(false);
      synth.speak(utterance);
    });
    setSpeaking(true);
  };

  return (
    <button type="button" aria-pressed={speaking} onClick={toggle} className={className}>
      {speaking ? 'Arrêter la lecture' : 'Écouter la fiche'}
    </button>
  );
}
