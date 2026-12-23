// Subibaja: dos pesos a distancias medidas desde el apoyo (brazos
// perpendiculares). Se desprecia el peso de la tabla. Momento positivo =
// antihorario = baja el lado izquierdo.
import { G, cleanReading, finite } from './common.js';

export function subibaja({ m1, d1, m2, d2, g = G }) {
  const momentoIzquierdo = Math.max(0, finite(m1)) * g * Math.max(0, finite(d1));
  const momentoDerecho = Math.max(0, finite(m2)) * g * Math.max(0, finite(d2));
  let momentoNeto = momentoIzquierdo - momentoDerecho;
  const equilibrio = Math.abs(momentoNeto) < 0.5;
  if (equilibrio) momentoNeto = 0;
  return { m1, d1, m2, d2, momentoIzquierdo, momentoDerecho, momentoNeto, equilibrio, baja: equilibrio ? null : momentoNeto > 0 ? 'izquierda' : 'derecha' };
}

/** Distancia a la que la derecha tiene que sentarse para equilibrar. */
export const distanciaEquilibrio = ({ m1, d1, m2 }) => (m2 > 0 ? (m1 * d1) / m2 : null);

export const subibajaReading = s => cleanReading({ m1: s.m1, d1: s.d1, m2: s.m2, d2: s.d2, momentoNeto: s.momentoNeto, equilibrio: s.equilibrio ? 1 : 0 });
