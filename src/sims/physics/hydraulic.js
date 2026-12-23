// Gato hidráulico (principio de Pascal): la presión es la misma en los dos
// pistones. Sin rozamiento, sin fugas y con líquido que no se comprime.
import { G, cleanReading, finite } from './common.js';

/** Áreas en cm², alturas y carrera en m. */
export function gato({ masa, areaChica, areaGrande, altura, carrera = 0.1, g = G }) {
  const a1 = Math.max(0.01, finite(areaChica, 1));
  const a2 = Math.max(0.01, finite(areaGrande, 1));
  const h2 = Math.max(0, finite(altura));
  const fuerzaSalida = Math.max(0, finite(masa)) * g;
  const fuerzaEntrada = (fuerzaSalida * a1) / a2;
  const presion = fuerzaEntrada / (a1 * 1e-4); // Pa
  const carreraEntrada = (h2 * a2) / a1;
  return {
    areaChica: a1, areaGrande: a2, altura: h2, fuerzaEntrada, fuerzaSalida, presion, carreraEntrada,
    bombeadas: carrera > 0 ? Math.max(1, Math.ceil(carreraEntrada / carrera - 1e-9)) : 1,
    ganancia: a2 / a1,
  };
}

export const gatoReading = g => cleanReading({ fuerzaEntrada: g.fuerzaEntrada, fuerzaSalida: g.fuerzaSalida, carreraEntrada: g.carreraEntrada });
