'use client';

interface OfflineQueueBannerProps {
  isOnline: boolean;
  pendingCount: number;
  syncing: boolean;
  syncMessage: string | null;
  onSyncNow: () => void;
}

export function OfflineQueueBanner({
  isOnline,
  pendingCount,
  syncing,
  syncMessage,
  onSyncNow,
}: Readonly<OfflineQueueBannerProps>) {
  if (isOnline && pendingCount === 0 && !syncMessage) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl border p-3.5 text-sm ${
        isOnline
          ? 'border-[var(--sea)] bg-[var(--foam)]'
          : 'border-[var(--warn)] bg-[var(--foam)]'
      }`}
    >
      {!isOnline && (
        <p className="font-bold text-[var(--warn)]">
          Mode hors-ligne détecté : votre brouillon est sauvegardé sur l’appareil.
        </p>
      )}
      {pendingCount > 0 && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium">
            {pendingCount} fiche{pendingCount > 1 ? 's' : ''} en attente d’envoi dès le retour du
            réseau.
          </p>
          {isOnline && (
            <button
              type="button"
              disabled={syncing}
              onClick={onSyncNow}
              className="min-h-11 rounded-lg bg-[var(--sea)] px-3.5 py-2 text-xs font-bold text-[var(--on-accent)] disabled:opacity-50"
            >
              {syncing ? 'Envoi en cours…' : 'Envoyer maintenant'}
            </button>
          )}
        </div>
      )}
      {syncMessage && <p className="mt-1 font-medium text-[var(--ok)]">{syncMessage}</p>}
    </div>
  );
}
