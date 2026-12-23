// Qué sigue después de terminar un momento de un contenido (lógica pura).
import { MOMENTS } from '../curriculum/steps.js';

/**
 * El siguiente momento sin hacer: primero los que vienen después, en orden, y
 * si no, alguno que haya quedado atrás. Después de Comprobá (o si no queda
 * nada) devuelve null: toca el contenido que sigue.
 */
export function siguientePaso(momento, pasos = {}) {
  if (momento === 'comproba') return null;
  const despues = MOMENTS.slice(MOMENTS.indexOf(momento) + 1).find(item => !pasos[item]);
  return despues ?? MOMENTS.find(item => item !== momento && !pasos[item]) ?? null;
}
