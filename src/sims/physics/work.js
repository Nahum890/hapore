// Trabajo de una fuerza constante en un desplazamiento recto: W = F·d·cos θ.
import { cleanReading, finite, toRad } from './common.js';

export function trabajo({ fuerza, angulo, distancia, rozamiento = 0 }) {
  const F = Math.max(0, finite(fuerza));
  const d = Math.max(0, finite(distancia));
  let coseno = Math.cos(toRad(finite(angulo)));
  if (Math.abs(coseno) < 1e-9) coseno = 0; // a 90° no queda un resto de coma flotante
  const W = F * d * coseno + 0;
  const trabajoRozamiento = -Math.max(0, finite(rozamiento)) * d + 0;
  return {
    trabajo: W,
    tipo: W > 1e-9 ? 'motor' : W < -1e-9 ? 'resistente' : 'nulo',
    trabajoRozamiento,
    total: W + trabajoRozamiento,
  };
}

export const trabajoReading = w => cleanReading({ trabajo: w.trabajo });
