import type { Spot } from '../types';

/** Spots réels de la côte atlantique (coordonnées approximatives de la plage, nature du fond). */
export const MOCK_SPOTS: Spot[] = [
  { id: 'biarritz-cote-des-basques', name: 'Côte des Basques', city: 'Biarritz', lat: 43.4785, lon: -1.5675, seabed: 'sable-roche' },
  { id: 'anglet-les-cavaliers', name: 'Les Cavaliers', city: 'Anglet', lat: 43.5161, lon: -1.5322, seabed: 'sable' },
  { id: 'hossegor-la-graviere', name: 'La Gravière', city: 'Hossegor', lat: 43.6735, lon: -1.4428, seabed: 'sable' },
  { id: 'seignosse-les-estagnots', name: 'Les Estagnots', city: 'Seignosse', lat: 43.6935, lon: -1.4383, seabed: 'sable' },
  { id: 'guethary-parlementia', name: 'Parlementia', city: 'Guéthary', lat: 43.4269, lon: -1.6125, seabed: 'roche' },
  { id: 'lacanau-centrale', name: 'Plage Centrale', city: 'Lacanau', lat: 45.0013, lon: -1.2041, seabed: 'sable' },
  { id: 'lacanau-nord', name: 'Plage Nord', city: 'Lacanau', lat: 45.0102, lon: -1.2023, seabed: 'sable' },
  { id: 'plomeur-la-torche', name: 'La Torche', city: 'Plomeur', lat: 47.8369, lon: -4.3497, seabed: 'sable-roche' },
];
