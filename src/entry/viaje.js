// La física del primer viaje: un colectivo a velocidad constante hasta la parada.
// Funciones puras, sin DOM (tests/primer-viaje.test.js). La escena que las
// dibuja está en ViajeColectivo.jsx.

export const DISTANCIA = 75; // metros hasta la parada
export const MARCAS = Object.freeze([0, 25, 50, 75]);
export const VELOCIDAD = Object.freeze({ min: 5, max: 25, inicial: 10 }); // m/s, de 1 en 1

/** Solo velocidades que el control ofrece: enteras y dentro del rango. */
export function velocidadValida(valor) {
  const numeroEntero = Math.round(Number(valor));
  if (!Number.isFinite(numeroEntero)) return VELOCIDAD.inicial;
  return Math.min(VELOCIDAD.max, Math.max(VELOCIDAD.min, numeroEntero));
}

/** Segundos que tarda: t = d / v. */
export const tiempoDeViaje = (velocidad, distancia = DISTANCIA) => distancia / velocidad;

/** Metros recorridos a los `segundos` de salir: d = v · t, sin pasar de la parada. */
export function posicionEn(velocidad, segundos, distancia = DISTANCIA) {
  return Math.min(distancia, Math.max(0, velocidad * segundos));
}

export const aKilometrosPorHora = velocidad => velocidad * 3.6;

/** Con coma y a lo sumo un decimal. `exacto` dice si no hizo falta redondear. */
export function numero(valor) {
  const redondeado = Math.round(valor * 10) / 10;
  return { texto: String(redondeado).replace('.', ','), exacto: Math.abs(redondeado - valor) < 1e-9 };
}
