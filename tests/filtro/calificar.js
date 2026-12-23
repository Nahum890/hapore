// Pone nota a una respuesta del motor: «bien», «calla», «bien callado» o el
// error dicho con todas las letras. Compara siempre en unidades del sistema
// internacional: dar 30 horas por 30 minutos es un error, no otra unidad.
import { respuestaDelMotor } from '../../src/ai/motor/bot.js';
import { unidadPorNombre } from '../../src/ai/motor/index.js';

const OTRAS = { 'km/h': 1 / 3.6, 'cm/s': 0.01, cm: 0.01, mm: 1e-3, km: 1000, min: 60, h: 3600, g: 1e-3, t: 1000, 'cm²': 1e-4, L: 1e-3, kW: 1000, kJ: 1000, MJ: 1e6, kWh: 3.6e6, kPa: 1000, kN: 1000, HP: 746, CV: 735.5, rpm: 1 / 60 };
const alSI = (valor, unidad) => { const f = OTRAS[unidad] ?? unidadPorNombre(unidad)?.factor; return typeof f === 'number' ? valor * f : valor; };
const parecidos = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) <= 0.015 * Math.max(Math.abs(b), 1e-9) + 1e-9;

export function calificar({ t, r, u, gn }) {
  const x = respuestaDelMotor(t, gn ? 'gn-jopara' : 'es', () => ({ nombre: 'x', cita: '' }), []);
  if (x?.estado !== 'resuelto') return r === null ? 'bien callado' : 'calla';
  const dados = x.motor.c.resultados.flatMap(y => [y, y.otra].filter(Boolean).flatMap(z => [z.valor, alSI(z.valor, y.unidad)]));
  if (r === null) return `contesta sin tener con qué: ${dados}`;
  return dados.some(d => parecidos(d, r) || parecidos(d, alSI(r, u))) ? 'bien' : `da ${dados}, y es ${r} ${u}`;
}
