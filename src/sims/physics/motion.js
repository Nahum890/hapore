// MRU y MRUV en línea recta. Unidades SI: m, s, m/s, m/s².
import { cleanReading, finite } from './common.js';

/** Recorrido de distancia conocida a velocidad constante. Con v = 0 no llega nunca. */
export function mru({ velocidad, distancia }) {
  const v = Math.max(0, finite(velocidad));
  const d = Math.max(0, finite(distancia));
  const llega = v > 0 || d === 0;
  const tiempo = llega ? (v > 0 ? d / v : 0) : null;
  return {
    velocidad: v, distancia: d, llega, tiempo,
    /** Posición a los t segundos; la observación termina en la parada. */
    x: t => (v > 0 ? Math.min(d, v * Math.max(0, t)) : 0),
  };
}

export const mruReading = m => cleanReading({ velocidad: m.velocidad, distancia: m.distancia, tiempoLlegada: m.llega ? m.tiempo : NaN });

/**
 * Móvil con aceleración constante. `accion`: 'frena' o 'acelera';
 * `aceleracion` es el módulo (≥ 0). Al frenar se detiene en v = 0 y no vuelve.
 */
export function mruv({ velocidadInicial, aceleracion, accion = 'frena', duracion = 5 }) {
  const v0 = Math.max(0, finite(velocidadInicial));
  const module = Math.max(0, finite(aceleracion));
  const frena = accion === 'frena' && module > 0;
  const a = accion === 'frena' ? -module : module;
  const tiempo = frena ? v0 / module : Math.max(0, finite(duracion));
  const at = t => {
    const tau = Math.min(Math.max(0, t), tiempo);
    return { x: v0 * tau + 0.5 * a * tau * tau, v: Math.max(0, v0 + a * tau) };
  };
  const final = at(tiempo);
  return {
    v0, a, accion, frena, tiempo,
    distancia: final.x,
    velocidadFinal: frena ? 0 : final.v,
    x: t => at(t).x,
    v: t => at(t).v,
  };
}

export function mruvReading(m) {
  return cleanReading(m.frena
    ? { velocidadInicial: m.v0, distanciaFrenado: m.distancia, tiempoFrenado: m.tiempo, velocidadFinal: m.velocidadFinal }
    : { velocidadFinal: m.velocidadFinal });
}
