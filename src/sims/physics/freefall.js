// Movimiento vertical: caída (o tiro hacia arriba) desde una altura, con o sin
// aire. Positivo hacia arriba. Con aire, resistencia cuadrática: la fórmula es
// exacta (no se integra paso a paso).
import { G, cleanReading, finite } from './common.js';

export const GRAVEDADES = { tierra: G, luna: 1.62 };
/** Velocidad límite aproximada en el aire (m/s): un mango y una hoja seca. */
export const V_LIMITE = { mango: 39, hoja: 1.2 };

// ln(cosh x) y acosh(e^a) escritos para que no desborden con números grandes.
const lnCosh = x => x + Math.log1p(Math.exp(-2 * x)) - Math.LN2;
const acoshExp = a => a + Math.log1p(Math.sqrt(-Math.expm1(-2 * a)));

/**
 * Cuerpo que sale desde `altura` con velocidad inicial `v0` hacia arriba (0 =
 * se suelta). `vt` es su velocidad límite (Infinity: sin aire).
 * Devuelve tiempo hasta el piso, rapidez de llegada, altura máxima, y(t), v(t).
 */
export function vertical({ altura, v0 = 0, g = G, vt = Infinity }) {
  const h = Math.max(0, finite(altura));
  const u = Math.max(0, finite(v0));
  if (!Number.isFinite(vt)) {
    const tiempo = (u + Math.sqrt(u * u + 2 * g * h)) / g;
    return {
      tiempo,
      velocidadFinal: Math.sqrt(u * u + 2 * g * h),
      alturaMaxima: h + (u * u) / (2 * g),
      y: t => { if (t >= tiempo) return 0; const tau = Math.max(0, t); return Math.max(0, h + u * tau - 0.5 * g * tau * tau); },
      v: t => u - g * Math.min(Math.max(0, t), tiempo),
    };
  }
  const phase = Math.atan(u / vt);
  const tSube = (vt / g) * phase;
  const hMax = h + ((vt * vt) / (2 * g)) * Math.log1p((u * u) / (vt * vt));
  const tBaja = (vt / g) * acoshExp((g * hMax) / (vt * vt));
  const tiempo = tSube + tBaja;
  return {
    tiempo,
    velocidadFinal: vt * Math.tanh((g * tBaja) / vt),
    alturaMaxima: hMax,
    y: t => {
      if (t >= tiempo) return 0;
      const tau = Math.max(0, t);
      if (tau < tSube) return h + ((vt * vt) / g) * Math.log(Math.cos(phase - (g * tau) / vt) / Math.cos(phase));
      return Math.max(0, hMax - ((vt * vt) / g) * lnCosh((g * (tau - tSube)) / vt));
    },
    v: t => {
      const tau = Math.min(Math.max(0, t), tiempo);
      if (tau < tSube) return vt * Math.tan(phase - (g * tau) / vt);
      return -vt * Math.tanh((g * (tau - tSube)) / vt);
    },
  };
}

/** Mango y hoja juntos, desde la misma altura y con la misma velocidad inicial. */
export function caida({ altura, v0 = 0, aire = false, g = G }) {
  return {
    v0: finite(v0), g, aire: aire ? 1 : 0,
    mango: vertical({ altura, v0, g, vt: aire ? V_LIMITE.mango : Infinity }),
    hoja: vertical({ altura, v0, g, vt: aire ? V_LIMITE.hoja : Infinity }),
  };
}

/** Las lecturas son las del mango. */
export const caidaReading = ({ mango, v0, g, aire }) => cleanReading({ velocidadInicial: v0, gravedad: g, aire, tiempoCaida: mango.tiempo, velocidadFinal: mango.velocidadFinal, alturaMaxima: mango.alturaMaxima });
