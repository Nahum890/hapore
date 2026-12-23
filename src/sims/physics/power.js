// Bomba que sube agua: potencia útil P = m·g·h / t. El motor consume más.
import { G, clamp, cleanReading, finite } from './common.js';

export function bomba({ litros, altura, tiempo, rendimiento = 0.6, g = G }) {
  const masa = Math.max(0, finite(litros)); // 1 L de agua tiene 1 kg de masa
  const h = Math.max(0, finite(altura));
  const t = finite(tiempo) > 0 ? tiempo : NaN;
  const eta = clamp(finite(rendimiento, 1), 0.01, 1);
  const energia = masa * g * h;
  const potencia = energia / t;
  return { masa, altura: h, tiempo: t, energia, potencia, potenciaMotor: potencia / eta };
}

export const bombaReading = b => cleanReading({ litros: b.masa, altura: b.altura, potencia: b.potencia, tiempo: b.tiempo });
