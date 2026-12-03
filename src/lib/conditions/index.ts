import { mockConditions } from '../mocks/conditions';
import type { Conditions, Spot } from '../types';

/**
 * Fournisseur de conditions (périmètre personne 2).
 * Version socle : données de démo. À remplacer par Open-Meteo (Marine + Forecast) avec cache.
 */
export async function fetchConditions(spot: Spot, now = new Date()): Promise<Conditions> {
  return mockConditions(spot, now);
}
