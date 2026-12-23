// «Comprobá»: tres preguntas sin nota (lógica pura).
import { seededRandom } from '../curriculum/practice.js';

/** Orden en que se muestran las opciones (la correcta no queda siempre igual). */
export function mezclar(cantidad, semilla) {
  const orden = Array.from({ length: cantidad }, (_, index) => index);
  const azar = seededRandom(semilla);
  for (let i = orden.length - 1; i > 0; i -= 1) {
    const j = Math.floor(azar() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  return orden;
}

/** Qué quedó claro y qué conviene repasar. Saltar una pregunta también es «repasar». */
export function resumen(preguntas, elegidas) {
  const claro = [];
  const repasar = [];
  preguntas.forEach((pregunta, index) => (elegidas[index] === pregunta.a ? claro : repasar).push(index));
  return { claro, repasar };
}
