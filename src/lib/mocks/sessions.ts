import { PRODUCTS, SYMPTOMS, WASTE_TYPES, type Practice, type SurfSession } from '../types';
import { pick, pickInt, seededRandom } from './random';
import { MOCK_SPOTS } from './spots';

const WATERMEN = ['Maïa', 'Lucas', 'Inès', 'Tom', 'Jade', 'Hugo', 'Lina', 'Noé', 'Zoé', 'Malo'];
const PRACTICE_POOL: Practice[] = ['surf', 'surf', 'surf', 'bodyboard', 'kitesurf', 'paddle', 'nage'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function minutesToTime(totalMin: number): string {
  return `${pad(Math.floor(totalMin / 60) % 24)}:${pad(totalMin % 60)}`;
}

/**
 * Génère des sessions réalistes, réparties sur les `days` jours précédant `today`.
 * Déterministe pour une même graine.
 */
export function generateMockSessions(count = 60, today = new Date('2026-12-03T12:00:00Z'), seed = 42): SurfSession[] {
  const rand = seededRandom(seed);
  const sessions: SurfSession[] = [];
  for (let i = 0; i < count; i++) {
    const spot = pick(rand, MOCK_SPOTS);
    const daysAgo = pickInt(rand, 0, 90);
    const date = new Date(today.getTime() - daysAgo * 86_400_000);
    const start = pickInt(rand, 7 * 60, 17 * 60);
    const duration = pick(rand, [30, 45, 60, 75, 90, 120, 150]);
    const products = PRODUCTS.filter(() => rand() < 0.18);
    const waste = WASTE_TYPES.filter(() => rand() < 0.22).map((type) => ({ type, count: pickInt(rand, 1, 6) }));
    const symptoms = rand() < 0.15 ? [pick(rand, SYMPTOMS)] : [];
    const isoDate = date.toISOString().slice(0, 10);
    sessions.push({
      id: `mock-${String(i + 1).padStart(3, '0')}`,
      spotId: spot.id,
      waterman: pick(rand, WATERMEN),
      practice: pick(rand, PRACTICE_POOL),
      date: isoDate,
      startTime: minutesToTime(start),
      endTime: minutesToTime(start + duration),
      durationMin: duration,
      crowd: {
        bathers: pickInt(rand, 0, 25),
        practitioners: pickInt(rand, 1, 40),
        fishingBoats: pickInt(rand, 0, 3),
        leisureBoats: pickInt(rand, 0, 4),
        sailBoats: pickInt(rand, 0, 3),
      },
      products,
      waste,
      symptoms,
      source: 'import',
      createdAt: `${isoDate}T${minutesToTime(start + duration)}:00.000Z`,
    });
  }
  return sessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
