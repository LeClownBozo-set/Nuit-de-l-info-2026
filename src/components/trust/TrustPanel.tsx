interface TrustPanelProps {
  spotId: string;
}

/** Panneau « Vérifier ce chiffre » du score d'eau (périmètre personne 4). Version socle : vide. */
export function TrustPanel({ spotId }: Readonly<TrustPanelProps>) {
  return <div data-slot="trust-panel" data-spot={spotId} hidden />;
}
