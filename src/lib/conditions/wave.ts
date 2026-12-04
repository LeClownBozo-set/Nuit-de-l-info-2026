/**
 * Tracé SVG d'une bande d'eau dont le bord inférieur ondule : de y = 0 jusqu'à la ligne de vagues.
 * Chaque période est un creux puis une crête (une courbe q puis des t qui se reflètent).
 * La largeur doit contenir un nombre pair de périodes pour que l'animation sur une demi-largeur boucle sans saut.
 */
export function buildWavePath(width: number, period: number, amplitude: number, baseline: number): string {
  const periods = width / period;
  if (!Number.isInteger(periods) || periods % 2 !== 0) {
    throw new Error('La largeur doit contenir un nombre pair de périodes entières.');
  }
  const half = period / 2;
  const reflected = ` t${half} 0`.repeat(periods * 2 - 1);
  return `M0 0V${baseline} q${period / 4} ${amplitude} ${half} 0${reflected}V0Z`;
}
