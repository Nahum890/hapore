// Loma en bici sin pedalear. Con rozamiento, una fracción de la energía del
// comienzo termina como energía térmica (repartida a lo largo de la bajada).
import { G, clamp, cleanReading, finite } from './common.js';

/** Largo horizontal de la bajada, en alturas. */
export const LARGO_LOMA = 2.5;

export function loma({ altura, masa, fraccion = 0, g = G }) {
  const h = Math.max(0.01, finite(altura, 1));
  const m = Math.max(0, finite(masa));
  const f = clamp(finite(fraccion), 0, 0.95);
  const D = LARGO_LOMA * h;
  const energiaInicial = m * g * h;
  /** Altura del suelo a la distancia horizontal x: arranca empinado y llega plano. */
  const y = x => (x >= D ? 0 : h * (1 - Math.max(0, x) / D) ** 2);
  const pendiente = x => (x >= D ? 0 : (-2 * h * (1 - Math.max(0, x) / D)) / D);
  const fraccionRecorrida = x => clamp(x / D, 0, 1);
  const v = x => Math.sqrt(Math.max(0, 2 * g * (h - y(x) - f * h * fraccionRecorrida(x))));
  const energias = x => {
    const potencial = m * g * y(x);
    const termica = f * energiaInicial * fraccionRecorrida(x);
    return { potencial, termica, cinetica: 0.5 * m * v(x) ** 2 };
  };
  const velocidadAbajo = Math.sqrt(2 * g * h * (1 - f));
  return { altura: h, masa: m, fraccion: f, largo: D, energiaInicial, velocidadAbajo, energiaMecanica: energiaInicial * (1 - f), termicaAbajo: f * energiaInicial, y, pendiente, v, energias };
}

/**
 * Tabla tiempo → posición de la bajada, para animarla. Se integra dt = ds / v
 * con x = D·u², que evita dividir por cero al arrancar del reposo.
 */
export function tiemposLoma(sim, pasos = 160) {
  const { largo: D, v, pendiente } = sim;
  const tabla = [{ t: 0, x: 0 }];
  let t = 0;
  for (let i = 0; i < pasos; i += 1) {
    const u = (i + 0.5) / pasos;
    const x = D * u * u;
    const ds = Math.hypot(1, pendiente(x)) * 2 * D * u * (1 / pasos);
    t += ds / Math.max(v(x), 1e-6);
    const uFin = (i + 1) / pasos;
    tabla.push({ t, x: D * uFin * uFin });
  }
  return tabla;
}

/** Posición horizontal a los t segundos según la tabla. */
export function xEnTiempo(tabla, t) {
  const ultimo = tabla[tabla.length - 1];
  if (t <= 0) return 0;
  if (t >= ultimo.t) return ultimo.x;
  let lo = 0, hi = tabla.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tabla[mid].t <= t) lo = mid; else hi = mid; }
  const a = tabla[lo], b = tabla[hi];
  return a.x + ((t - a.t) / (b.t - a.t || 1)) * (b.x - a.x);
}

export const lomaReading = sim => cleanReading({ rozamiento: sim.fraccion, velocidadAbajo: sim.velocidadAbajo, energiaMecanica: sim.energiaMecanica });
