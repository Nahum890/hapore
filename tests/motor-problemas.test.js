// El motor contra 477 problemas escritos aparte, con sus resultados: en la app no
// puede salir ningún número equivocado. Callarse está permitido; errar, no.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leer, resolverLectura, unidadPorNombre } from '../src/ai/motor/index.js';
import { resultados } from '../src/ai/motor/texto.js';
import RuleTutorProvider from '../src/ai/RuleTutorProvider.js';
import problemas from './datos/problemas.json' with { type: 'json' };

// Cuántos resuelve hoy. Si baja, algo se rompió; si sube, conviene subir el número.
const RESUELTOS = 329;

const OTRAS = { 'km/h': 1 / 3.6, 'cm/s': 0.01, cm: 0.01, mm: 1e-3, km: 1000, min: 60, h: 3600, g: 1e-3, t: 1000, 'cm²': 1e-4, L: 1e-3, kW: 1000, kJ: 1000, MJ: 1e6, kWh: 3.6e6, kPa: 1000, kN: 1000, HP: 746, hp: 746, CV: 735.5, rpm: 1 / 60 };
// (las temperaturas no se multiplican: su «factor» es una letra)
const alSI = (valor, unidad) => { const f = OTRAS[unidad] ?? unidadPorNombre(unidad)?.factor; return typeof f === 'number' ? valor * f : valor; };
const parecidos = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) <= 0.015 * Math.max(Math.abs(b), 1e-9) + 1e-9;

function calificar(problema) {
  const r = resolverLectura(leer(problema.texto)), esperadas = problema.respuestas;
  if (r.estado === 'imposible' && problema.tipo !== 'imposible') return 'dice que es imposible y no lo es';
  if (r.estado !== 'resuelto') return esperadas.length ? 'calla' : 'bien callado';
  if (!esperadas.length) return 'contesta sin tener con qué';
  const dados = r.c.resultados.flatMap(x => [alSI(x.valor, x.unidad), ...(x.otra ? [alSI(x.otra.valor ?? x.otra, x.unidad)] : [])]);
  const sirve = e => [alSI(e.valor, e.unidad), ...(e.alternativas ?? []).map(a => (typeof a === 'object' ? alSI(a.valor, a.unidad ?? e.unidad) : alSI(a, e.unidad)))].some(v => dados.some(d => parecidos(d, v)));
  return esperadas.every(sirve) ? 'bien' : `da ${r.c.resultados.map(x => `${x.sim} = ${x.valor} ${x.unidad}`).join('; ')}`;
}
const notas = problemas.map(p => ({ p, nota: calificar(p) }));
const lista = xs => xs.map(({ p, nota }) => `${p.id}: ${nota} — ${p.texto}`).join('\n');

test('ningún resultado del motor es equivocado', () => {
  const mal = notas.filter(({ nota }) => !['bien', 'calla', 'bien callado'].includes(nota));
  assert.equal(mal.length, 0, lista(mal));
});

test(`resuelve al menos ${RESUELTOS} de los ${problemas.length} problemas`, () => {
  assert.ok(notas.filter(x => x.nota === 'bien').length >= RESUELTOS, `resuelve ${notas.filter(x => x.nota === 'bien').length}`);
});

test('cuando faltan datos o algo no puede ser, no da un número', () => {
  const sinSolucion = notas.filter(({ p }) => !p.respuestas.length);
  assert.ok(sinSolucion.length >= 70);
  assert.deepEqual(sinSolucion.filter(x => x.nota !== 'bien callado').map(x => x.p.id), []);
});

const plano = texto => texto.replace(/[_{}]/g, '');
test('el chat entero dice lo mismo que el motor, y si el motor calla no da resultados', async () => {
  const tutor = new RuleTutorProvider(), malos = [];
  for (const language of ['es', 'gn-jopara']) for (const p of problemas) {
    const r = resolverLectura(leer(p.texto)), { message } = await tutor.respond({ tipo: 'charla_libre', message: p.texto, history: [], language });
    const bien = r.estado === 'resuelto' ? resultados(r).every(x => plano(message).includes(plano(x.texto))) : !/Resultado:/.test(message);
    if (!bien) malos.push(`${p.id} (${language}): ${message.slice(0, 160)}`);
  }
  assert.deepEqual(malos, []);
});

test('ningún texto sale roto, ni en español ni en jopara', async () => {
  const roto = /\b(?:false|undefined|null|NaN|Infinity)\b|\[object|:\s*\.(?:\s|$)|«\s*»|\(\s*\)|−\s*−|\s,|\$\{|,,|\{|\}|¿\s|\s\?/, tutor = new RuleTutorProvider(), malos = [];
  for (const language of ['es', 'gn-jopara']) for (const p of problemas) {
    const { message } = await tutor.respond({ tipo: 'charla_libre', message: p.texto, history: [], language });
    const linea = message.split('\n').find(x => roto.test(x));
    if (linea !== undefined) malos.push(`${p.id} (${language}): ${linea}`);
  }
  assert.deepEqual(malos, []);
});
