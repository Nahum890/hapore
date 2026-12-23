// Movimiento circular uniforme visto desde arriba (x a la derecha, y hacia
// adelante, giro antihorario). Al soltarse sigue recto, por la tangente.
import { cleanReading, finite } from './common.js';

export function circular({ radio, periodo }) {
  const r = Math.max(0, finite(radio));
  const T = finite(periodo) > 0 ? periodo : Infinity;
  const omega = (2 * Math.PI) / T;
  const velocidad = omega * r;
  return { radio: r, periodo: T, omega, velocidad, aceleracionCentripeta: r > 0 ? (velocidad * velocidad) / r : 0 };
}

/** Posición con el ángulo `theta` (radianes) desde el centro. */
export const posicion = (radio, theta) => ({ x: radio * Math.cos(theta), y: radio * Math.sin(theta) });

/**
 * Después de soltarse en `theta`, a los `dt` segundos: línea recta tangente al
 * círculo, con la misma rapidez (no hay fuerza que la curve).
 */
export function soltado({ radio, periodo }, theta, dt) {
  const { velocidad } = circular({ radio, periodo });
  const p = posicion(radio, theta);
  return { x: p.x - Math.sin(theta) * velocidad * dt, y: p.y + Math.cos(theta) * velocidad * dt };
}

export const circularReading = c => cleanReading({ aceleracionCentripeta: c.aceleracionCentripeta, velocidad: c.velocidad, periodo: c.periodo });
