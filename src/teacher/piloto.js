// Cuánto lleva el docente del piloto. Se ve en «Piloto» (entry/Piloto.jsx), que
// es donde se lo busca a propósito; «Hoy» no lo nombra.
import { PILOT } from '../config/pilot.js';
import { actividadesDadas } from './logica.js';

/** La frase y sus datos para t(), a partir de lo marcado como dado. */
export function avanceDelPiloto(registro) {
  const n = actividadesDadas(registro);
  const clave = n === 0 ? 'te.piloto.cero' : n === 1 ? 'te.piloto.llevaUna' : 'te.piloto.llevas';
  return [clave, { n, total: PILOT.actividades }];
}
