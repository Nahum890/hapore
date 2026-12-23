// Constantes y utilidades puras de los simuladores (sin React: se prueban con node:test).
export const G = 9.8;

export const finite = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const toRad = degrees => (degrees * Math.PI) / 180;

/**
 * Lecturas que avisa un simulador (onReading): solo números finitos, sin el
 * ruido de la coma flotante. Las que no corresponden al caso no se mandan.
 */
export function cleanReading(reading) {
  return Object.fromEntries(Object.entries(reading)
    .filter(([, value]) => Number.isFinite(value))
    .map(([key, value]) => [key, Math.round(value * 1e6) / 1e6 + 0]));
}
