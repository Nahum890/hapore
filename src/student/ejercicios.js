// Los tres ejercicios de una tanda de «Practicá» (lógica pura).
import { generateExercise } from '../curriculum/practice.js';

// Cuánto hay que hacer: raíces, cuadrados, ángulos y sumas pesan más que un dato.
const trabajo = ejercicio => (String(ejercicio.formula).match(/[+−√²]|sen|cos|tan/g) ?? []).length * 2 + (ejercicio.data?.length ?? 0);

/** El que pide bastante más que los otros dos, o -1: se avisa antes de empezarlo. */
export function masDificil(ejercicios) {
  const orden = ejercicios.map((ejercicio, index) => ({ index, peso: trabajo(ejercicio) })).sort((a, b) => b.peso - a.peso);
  return orden.length > 1 && orden[0].peso - orden[1].peso >= 2 ? orden[0].index : -1;
}

/** Toma los generadores que ya existen; cada ronda nueva sigue con los que vienen. */
export function armarEjercicios(generadores, semilla, ronda) {
  const validos = (generadores ?? []).filter(id => generateExercise(id, 1));
  if (!validos.length) return [];
  return [0, 1, 2].map(i => generateExercise(validos[(ronda * 3 + i) % validos.length], semilla + ronda * 977 + i * 7919));
}
