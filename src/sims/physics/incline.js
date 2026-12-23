// Carretilla en una rampa, empujada paralelo a la rampa; y la máquina de Atwood.
import { G, cleanReading, finite, toRad } from './common.js';

/**
 * Fuerzas y aceleración mientras la carretilla sube (el rozamiento tira hacia
 * abajo). `fuerzaConstante` es la que la hace subir sin cambiar la velocidad.
 */
export function rampa({ masa, angulo, mu, fuerza, g = G }) {
  const m = Math.max(1e-6, finite(masa, 1));
  const rad = toRad(finite(angulo));
  const F = Math.max(0, finite(fuerza));
  const peso = m * g;
  const normal = peso * Math.cos(rad);
  const paralela = peso * Math.sin(rad);
  const rozamiento = Math.max(0, finite(mu)) * normal;
  const fuerzaConstante = paralela + rozamiento;
  let aceleracion = (F - fuerzaConstante) / m;
  if (Math.abs(aceleracion) < 1e-9) aceleracion = 0;
  // Ya detenida: el rozamiento pasa a tirar hacia arriba; baja si ni así alcanza.
  const aBajada = F < paralela - rozamiento - 1e-9 ? (F - paralela + rozamiento) / m : 0;
  // El control va de a 1 N: con el más cercano a la fuerza exacta sube pareja, o
  // casi (la aceleración que queda se muestra igual).
  const estado = Math.abs(F - fuerzaConstante) <= 0.5 + 1e-9 ? 'constante' : aceleracion > 0 ? 'acelera' : aBajada < 0 ? 'vuelve' : 'frena';
  return { masa: m, fuerza: F, peso, normal, paralela, rozamiento, fuerzaConstante, aceleracion, aBajada, estado };
}

/**
 * `fuerzaConstante` se avisa solo si de verdad subió a velocidad constante: es
 * la fuerza que se usó. Si no, un reto se cumpliría empujando con cualquiera.
 */
export const rampaReading = r => cleanReading({ aceleracion: r.aceleracion, fuerzaConstante: r.estado === 'constante' ? r.fuerza : NaN });

/**
 * La carretilla arranca subiendo a `v0` desde `inicio` m en una rampa de `largo`
 * m. Devuelve cuánto dura la escena y la posición y velocidad en cada instante.
 */
export function recorridoRampa(r, { v0 = 0.8, largo = 4, inicio = 0.6, maxT = 8 } = {}) {
  const a = r.aceleracion;
  // Tiempo hasta llegar arriba subiendo (null si se detiene antes).
  const tiempoArriba = (() => {
    const resto = largo - inicio;
    const disc = v0 * v0 + 2 * a * resto;
    return disc < 0 ? null : (2 * resto) / (v0 + Math.sqrt(disc));
  })();
  const sube = t => ({ s: inicio + v0 * t + 0.5 * a * t * t, v: v0 + a * t });
  if (tiempoArriba !== null) {
    const fin = Math.min(maxT, tiempoArriba);
    return { duracion: fin, llega: tiempoArriba <= maxT, at: t => sube(Math.min(Math.max(0, t), fin)) };
  }
  const tPara = v0 / -a;
  const sPara = inicio + (v0 * v0) / (-2 * a);
  const tBaja = r.aBajada < 0 ? Math.sqrt((2 * sPara) / -r.aBajada) : 0;
  const fin = Math.min(maxT, tPara + (tBaja || 0.6));
  return {
    duracion: fin,
    llega: false,
    at: t => {
      const tau = Math.min(Math.max(0, t), fin);
      if (tau <= tPara) return sube(tau);
      const d = tau - tPara;
      return r.aBajada < 0 ? { s: Math.max(0, sPara + 0.5 * r.aBajada * d * d), v: r.aBajada * d } : { s: sPara, v: 0 };
    },
  };
}

/**
 * Lo que se vio al terminar. Sin rozamiento puede faltar un poco de fuerza y la
 * carretilla llega igual arriba, más lento: ahí no «vuelve para abajo».
 */
export const loQuePaso = (r, recorrido) => (r.estado === 'vuelve' && recorrido.at(recorrido.duracion).v >= 0 ? 'frena' : r.estado);

export function atwood({ m1, m2, g = G }) {
  const a = Math.max(1e-6, finite(m1, 1)), b = Math.max(1e-6, finite(m2, 1));
  return { aceleracion: (Math.abs(a - b) * g) / (a + b), tension: (2 * a * b * g) / (a + b), baja: a > b ? 'izquierda' : a < b ? 'derecha' : null };
}
