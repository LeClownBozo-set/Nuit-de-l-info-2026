'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { awardTokens } from '@/lib/casino/tokens';
import { notifyCasinoChange } from '@/lib/casino/useCasinoStore';
import type { Spot } from '@/lib/types';
import {
  createInitialDraft,
  draftToInput,
  TOTAL_FORM_STEPS,
  type SessionDraft,
} from '@/lib/validation/draft';
import {
  parseSessionInput,
  type SessionValidationError,
} from '@/lib/validation/session';
import { stepForErrorField, submitSessionToApi } from '@/lib/validation/submit';
import { FORM_STEPS } from './constants';
import { OfflineQueueBanner } from './OfflineQueueBanner';
import { SessionRecap, type SubmittedSessionSummary } from './SessionRecap';
import { SessionStepBasics } from './SessionStepBasics';
import { SessionStepCrowd } from './SessionStepCrowd';
import { SessionStepEnvironment } from './SessionStepEnvironment';
import { SessionStepProducts } from './SessionStepProducts';
import {
  clearSessionDraft,
  dropPendingSession,
  queueOfflineSession,
  saveSessionDraft,
  saveSessionPrefs,
  useOnlineStatus,
  usePendingQueue,
  useSessionPrefs,
  useStoredDraft,
} from './useSessionStorage';

interface SessionWizardProps {
  spots: readonly Spot[];
  initialSpotId?: string;
  serverNowIso: string;
}

interface StepProgressBarProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
}

/** Un pictogramme par étape : durée, monde à l'eau, produits, milieu. */
const STEP_ICONS: readonly IconName[] = ['clock', 'people', 'drop', 'waves'];

function stepCircleClass(isCurrent: boolean, isDone: boolean): string {
  if (isCurrent) return 'border-[var(--sea)] bg-[var(--sea)] text-[var(--on-accent)]';
  if (isDone) return 'border-[var(--ok)] bg-[var(--background)] text-[var(--ok)]';
  return 'border-[var(--line)] bg-[var(--background)] text-[var(--mute)]';
}

function StepProgressBar({ currentStep, onSelectStep }: Readonly<StepProgressBarProps>) {
  const progress = (currentStep / (FORM_STEPS.length - 1)) * 100;
  return (
    <nav aria-label="Étapes de la fiche" className="relative">
      <div aria-hidden="true" className="absolute top-5 right-[12.5%] left-[12.5%] h-0.5 bg-[var(--line)]">
        <div className="h-0.5 bg-[var(--ok)] transition-all" style={{ width: `${progress}%` }} />
      </div>
      <ol className="relative grid grid-cols-4">
        {FORM_STEPS.map((item, index) => {
          const isCurrent = index === currentStep;
          const isDone = index < currentStep;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => onSelectStep(index)}
                className="group flex min-h-11 w-full flex-col items-center gap-1.5 text-xs font-semibold sm:text-sm"
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition group-hover:border-[var(--sea)] ${stepCircleClass(isCurrent, isDone)}`}
                >
                  <Icon name={STEP_ICONS[index]} size={20} />
                </span>
                <span className={isCurrent ? 'text-[var(--foreground)]' : 'text-[var(--mute)]'}>{item.shortLabel}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface StepBodyProps {
  draft: SessionDraft;
  spots: readonly Spot[];
  onPatch: (patch: Partial<SessionDraft>) => void;
}

function StepBody({ draft, spots, onPatch }: Readonly<StepBodyProps>) {
  if (draft.step === 0) {
    return <SessionStepBasics draft={draft} spots={spots} onPatch={onPatch} />;
  }
  if (draft.step === 1) {
    return (
      <SessionStepCrowd
        crowd={draft.crowd}
        onChange={(crowd) => onPatch({ crowd })}
      />
    );
  }
  if (draft.step === 2) {
    return (
      <SessionStepProducts
        products={draft.products}
        onChange={(products) => onPatch({ products })}
      />
    );
  }
  return (
    <SessionStepEnvironment
      waste={draft.waste}
      symptoms={draft.symptoms}
      notes={draft.notes ?? ''}
      onWasteChange={(waste) => onPatch({ waste })}
      onSymptomsChange={(symptoms) => onPatch({ symptoms })}
      onNotesChange={(notes) => onPatch({ notes })}
    />
  );
}

export function SessionWizard({
  spots,
  initialSpotId,
  serverNowIso,
}: Readonly<SessionWizardProps>) {
  const isOnline = useOnlineStatus();
  const prefs = useSessionPrefs();
  const storedDraft = useStoredDraft();
  const pendingQueue = usePendingQueue();

  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<SessionValidationError[]>([]);
  const [submitted, setSubmitted] = useState<SubmittedSessionSummary | null>(null);

  const fallbackDraft = useMemo(
    () =>
      createInitialDraft({
        spots,
        querySpotId: initialSpotId,
        prefs,
        now: new Date(serverNowIso),
      }),
    [spots, initialSpotId, prefs, serverNowIso],
  );

  const draft = storedDraft ?? fallbackDraft;
  const activeStepDef = FORM_STEPS[draft.step] ?? FORM_STEPS[0];
  const isLastStep = draft.step === TOTAL_FORM_STEPS - 1;
  const querySpot = spots.find((s) => s.id === initialSpotId);
  const showSwitchSpotHint =
    Boolean(storedDraft && querySpot && storedDraft.spotId !== querySpot.id);

  function patchDraft(patch: Partial<SessionDraft>) {
    const next: SessionDraft = {
      ...draft,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    saveSessionDraft(next);
    if (patch.waterman !== undefined || patch.spotId !== undefined) {
      saveSessionPrefs({ waterman: next.waterman, lastSpotId: next.spotId });
    }
    if (errors.length > 0) setErrors([]);
  }

  function handleResetDraft() {
    clearSessionDraft();
    setErrors([]);
    setSubmitted(null);
    setSyncMessage(null);
  }

  const flushPendingQueue = useCallback(async () => {
    if (pendingQueue.length === 0) return;
    setSyncing(true);
    let sentCount = 0;
    for (const entry of pendingQueue) {
      const result = await submitSessionToApi(entry.payload);
      if (result.ok) {
        awardTokens(result.session);
        notifyCasinoChange();
        dropPendingSession(entry.localId);
        sentCount += 1;
      } else if (result.kind === 'network') {
        break;
      }
    }
    setSyncing(false);
    if (sentCount > 0) {
      setSyncMessage(
        `${sentCount} fiche${sentCount > 1 ? 's' : ''} hors-ligne envoyée${sentCount > 1 ? 's' : ''} avec succès !`,
      );
    }
  }, [pendingQueue]);

  useEffect(() => {
    const handleBackOnline = () => {
      void flushPendingQueue();
    };
    window.addEventListener('online', handleBackOnline);
    return () => window.removeEventListener('online', handleBackOnline);
  }, [flushPendingQueue]);

  async function handleSubmit() {
    const parsed = parseSessionInput(draftToInput(draft));
    if (!parsed.success) {
      setErrors(parsed.errors);
      const firstField = parsed.errors[0]?.field ?? 'spotId';
      patchDraft({ step: stepForErrorField(firstField) });
      return;
    }

    saveSessionPrefs({ waterman: parsed.data.waterman, lastSpotId: parsed.data.spotId });

    if (!isOnline) {
      queueOfflineSession(parsed.data);
      clearSessionDraft();
      setSyncMessage(
        'Hors ligne : votre fiche est sauvegardée sur l’appareil et partira dès le retour du réseau.',
      );
      return;
    }

    setSubmitting(true);
    const result = await submitSessionToApi(parsed.data);
    setSubmitting(false);

    if (result.ok) {
      const tokenAward = awardTokens(result.session);
      notifyCasinoChange();
      clearSessionDraft();
      setErrors([]);
      setSubmitted({
        session: result.session,
        monthlyExposureMin: result.monthlyExposureMin,
        monthlySessionsCount: result.monthlySessionsCount,
        tokenAward,
      });
      return;
    }

    if (result.kind === 'network') {
      queueOfflineSession(parsed.data);
      clearSessionDraft();
      setSyncMessage(
        'Réseau instable : votre fiche est mise en file d’attente locale et sera renvoyée automatiquement.',
      );
      return;
    }

    setErrors(
      result.details.length > 0 ? result.details : [{ field: 'session', message: result.message }],
    );
  }

  if (submitted) {
    const submittedSpot = spots.find((s) => s.id === submitted.session.spotId);
    return <SessionRecap result={submitted} spot={submittedSpot} onNewSession={handleResetDraft} />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Fiche de session</h1>
          <p className="mt-1 text-sm text-[var(--mute)]">Quatre écrans, une trentaine de secondes. Transmise à Surfrider.</p>
        </div>
        <Link
          href="/session/history"
          className="inline-flex min-h-11 items-center rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-bold hover:border-[var(--sea)]"
        >
          Mes sessions
        </Link>
      </div>

      <OfflineQueueBanner
        isOnline={isOnline}
        pendingCount={pendingQueue.length}
        syncing={syncing}
        syncMessage={syncMessage}
        onSyncNow={() => void flushPendingQueue()}
      />

      {showSwitchSpotHint && querySpot && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sea)] bg-[var(--foam)] p-3 text-sm">
          <span>
            Un brouillon est en cours. Voulez-vous sélectionner <strong>{querySpot.name}</strong> ?
          </span>
          <button
            type="button"
            onClick={() => patchDraft({ spotId: querySpot.id })}
            className="min-h-11 rounded-lg bg-[var(--sea)] px-3 py-1.5 text-xs font-bold text-[var(--on-accent)]"
          >
            Passer sur {querySpot.name}
          </button>
        </div>
      )}

      <StepProgressBar
        currentStep={draft.step}
        onSelectStep={(step) => patchDraft({ step })}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (isLastStep) {
            void handleSubmit();
          } else {
            patchDraft({ step: Math.min(TOTAL_FORM_STEPS - 1, draft.step + 1) });
          }
        }}
        className="space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--background)] p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--line)] pb-3">
          <div>
            <h2 className="text-xl font-extrabold">{activeStepDef.title}</h2>
            <p className="mt-0.5 text-sm text-[var(--mute)]">{activeStepDef.hint}</p>
          </div>
          {storedDraft && (
            <button
              type="button"
              onClick={handleResetDraft}
              className="min-h-11 rounded-lg px-2 text-xs font-semibold text-[var(--mute)] underline"
            >
              Effacer le brouillon
            </button>
          )}
        </div>

        {errors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--coral)] bg-[var(--foam)] p-3.5 text-sm"
          >
            <p className="font-bold text-[var(--coral)]">
              Veuillez corriger les éléments suivants :
            </p>
            <ul className="mt-1 list-disc pl-5">
              {errors.map((err) => (
                <li key={`${err.field}-${err.message}`}>{err.message}</li>
              ))}
            </ul>
          </div>
        )}

        <StepBody draft={draft} spots={spots} onPatch={patchDraft} />

        <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            disabled={draft.step === 0}
            onClick={() => patchDraft({ step: Math.max(0, draft.step - 1) })}
            className="min-h-12 rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-bold disabled:opacity-40"
          >
            Précédent
          </button>

          {isLastStep ? (
            <button
              type="submit"
              disabled={submitting}
              className="min-h-12 flex-1 rounded-xl bg-[var(--coral)] px-5 py-2.5 text-base font-extrabold text-[var(--on-accent)] transition hover:opacity-90 disabled:opacity-50 sm:flex-none"
            >
              {submitting ? 'Envoi en cours…' : 'Envoyer ma fiche'}
            </button>
          ) : (
            <button
              type="submit"
              className="min-h-12 flex-1 rounded-xl bg-[var(--sea)] px-5 py-2.5 text-base font-extrabold text-[var(--on-accent)] transition hover:opacity-90 sm:flex-none"
            >
              Suivant
            </button>
          )}
        </div>

        <p className="text-center text-xs text-[var(--mute)]">
          Brouillon enregistré sur cet appareil, même sans réseau.
        </p>
      </form>
    </div>
  );
}
