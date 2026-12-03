import type { Spot } from '../types';

export interface SpotWebcam {
  url: string;
  label: string;
  provider: string;
}

/**
 * Liens publics vers les pages webcam des spots de référence.
 * Le flux vidéo n'est jamais chargé automatiquement (sobriété GreenSkill : ouverture au clic).
 */
const FALLBACK_WEBCAMS: Record<string, SpotWebcam> = {
  'biarritz-cote-des-basques': {
    url: 'https://www.viewsurf.com/univers/surf/vue/12894-france-aquitaine-biarritz-cote-des-basques',
    label: 'Webcam Côte des Basques',
    provider: 'Viewsurf',
  },
  'anglet-les-cavaliers': {
    url: 'https://www.viewsurf.com/univers/surf/vue/14612-france-aquitaine-anglet-les-cavaliers',
    label: 'Webcam Les Cavaliers',
    provider: 'Viewsurf',
  },
  'hossegor-la-graviere': {
    url: 'https://www.viewsurf.com/univers/surf/vue/13542-france-aquitaine-soorts-hossegor-la-graviere',
    label: 'Webcam La Gravière',
    provider: 'Viewsurf',
  },
  'seignosse-les-estagnots': {
    url: 'https://www.viewsurf.com/univers/surf/vue/13610-france-aquitaine-seignosse-les-estagnots',
    label: 'Webcam Les Estagnots',
    provider: 'Viewsurf',
  },
  'guethary-parlementia': {
    url: 'https://www.viewsurf.com/univers/surf/vue/15064-france-aquitaine-guethary-parlementia',
    label: 'Webcam Parlementia',
    provider: 'Viewsurf',
  },
  'lacanau-centrale': {
    url: 'https://www.viewsurf.com/univers/surf/vue/13524-france-aquitaine-lacanau-plage-centrale',
    label: 'Webcam Lacanau Centrale',
    provider: 'Viewsurf',
  },
  'lacanau-nord': {
    url: 'https://www.viewsurf.com/univers/surf/vue/13526-france-aquitaine-lacanau-plage-nord',
    label: 'Webcam Lacanau Nord',
    provider: 'Viewsurf',
  },
  'plomeur-la-torche': {
    url: 'https://www.viewsurf.com/univers/surf/vue/13558-france-bretagne-plomeur-pointe-de-la-torche',
    label: 'Webcam La Torche',
    provider: 'Viewsurf',
  },
};

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Renvoie le lien webcam d'un spot en donnant priorité à `spot.webcamUrl` s'il est valide. */
export function getSpotWebcam(spot: Spot): SpotWebcam | null {
  if (spot.webcamUrl && isSafeHttpUrl(spot.webcamUrl)) {
    return {
      url: spot.webcamUrl,
      label: `Webcam ${spot.name}`,
      provider: 'Lien direct',
    };
  }
  return FALLBACK_WEBCAMS[spot.id] ?? null;
}
