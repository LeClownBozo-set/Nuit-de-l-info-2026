interface SpotOddsProps {
  spotId: string;
}

/** Cotes du spot et croupier IA (périmètre personne 6). Version socle : vide. */
export function SpotOdds({ spotId }: Readonly<SpotOddsProps>) {
  return <div data-slot="spot-odds" data-spot={spotId} hidden />;
}
