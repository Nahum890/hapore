// Palo horizontal en equilibrio apoyado en dos hombros, con una carga colgada.
// Se desprecia la masa del palo.
import { G, clamp, cleanReading, finite } from './common.js';

/** `posicion`: distancia (m) desde el apoyo izquierdo hasta donde cuelga la carga. */
export function palo({ masa, largo, posicion, g = G }) {
  const L = Math.max(0.01, finite(largo, 1));
  const x = clamp(finite(posicion), 0, L);
  const peso = Math.max(0, finite(masa)) * g;
  return { largo: L, posicion: x, peso, apoyoIzquierdo: (peso * (L - x)) / L, apoyoDerecho: (peso * x) / L };
}

export const paloReading = p => cleanReading({ peso: p.peso, apoyoIzquierdo: p.apoyoIzquierdo, apoyoDerecho: p.apoyoDerecho });
