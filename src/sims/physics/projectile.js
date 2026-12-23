// Tiro parabólico sin aire, y el problema del penal (altura al cruzar la línea).
import { G, cleanReading, finite, toRad } from './common.js';

export function tiro({ velocidad, angulo, altura = 0, g = G }) {
  const v = Math.max(0, finite(velocidad));
  const h = Math.max(0, finite(altura));
  const rad = toRad(finite(angulo));
  const vx = v * Math.cos(rad), vy = v * Math.sin(rad);
  const tiempo = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g;
  return {
    velocidad: v, angulo: finite(angulo), altura: h, g, vx, vy, tiempo,
    alcance: vx * tiempo,
    alturaMaxima: h + (vy > 0 ? (vy * vy) / (2 * g) : 0),
    x: t => vx * t,
    y: t => h + vy * t - 0.5 * g * t * t,
    vyEn: t => vy - g * t,
  };
}

/** Mayor alcance posible con esa rapidez desde esa altura. */
export const alcanceMaximo = (velocidad, altura = 0, g = G) => (velocidad / g) * Math.sqrt(velocidad * velocidad + 2 * g * altura);
/** Ángulo (en grados) del mayor alcance: 45° solo si sale y cae a la misma altura. */
export const anguloOptimo = (velocidad, altura = 0, g = G) => (velocidad > 0 ? (Math.asin(velocidad / Math.sqrt(2 * velocidad * velocidad + 2 * g * altura)) * 180) / Math.PI : 45);

export const tiroReading = f => cleanReading({ alcance: f.alcance, alturaMaxima: f.alturaMaxima, angulo: f.angulo, velocidad: f.velocidad, altura: f.altura, gravedad: f.g });

/** Penal: línea de arco a 11 m, travesaño (borde de abajo) a 2,44 m y 12 cm de grosor. */
export const ARCO = { distancia: 11, travesano: 2.44, grosor: 0.12 };

/**
 * La pelota se toma como un punto. resultado: 'gol', 'travesano', 'arriba' o
 * 'pica' (toca el piso antes de llegar a la línea).
 */
export function penal({ velocidad, angulo, g = G }) {
  const vuelo = tiro({ velocidad, angulo, g });
  if (!(vuelo.vx > 0) || vuelo.alcance < ARCO.distancia - 1e-9) {
    return { vuelo, resultado: 'pica', gol: 0, alturaEnArco: null, tiempoAlArco: null, cae: vuelo.alcance };
  }
  const tiempoAlArco = ARCO.distancia / vuelo.vx;
  const alturaEnArco = Math.max(0, vuelo.y(tiempoAlArco));
  const resultado = alturaEnArco < ARCO.travesano - 1e-6 ? 'gol' : alturaEnArco <= ARCO.travesano + ARCO.grosor + 1e-6 ? 'travesano' : 'arriba';
  return { vuelo, resultado, gol: resultado === 'gol' ? 1 : 0, alturaEnArco, tiempoAlArco, cae: vuelo.alcance };
}

export const penalReading = p => cleanReading({ alturaEnArco: p.alturaEnArco ?? NaN, gol: p.gol, tiempoAlArco: p.tiempoAlArco ?? NaN });
