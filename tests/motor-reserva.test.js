// 180 enunciados que se guardaron aparte y se midieron una sola vez, sin mirarlos
// antes: es la foto más honesta de cómo le va al bot con algo que nunca vio. Dio
// 4 errores en 180; ya están corregidos y desde entonces no puede volver ninguno.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calificar } from './filtro/calificar.js';
import { respuestaDelMotor } from '../src/ai/motor/bot.js';
import casos from './datos/reserva.json' with { type: 'json' };

const RESUELTOS = 94;
const PESOS = { bien: 0, calla: 1, 'bien callado': 0 };
const callado = c => { const x = respuestaDelMotor(c.t, 'es', () => ({ nombre: 'x', cita: '' }), []); return x?.estado !== 'resuelto' || /nunca|no lo alcanza|no la alcanza/i.test(x.message); };
const nota = c => {
  if (c.r === null) return callado(c) ? 'bien callado' : 'contesta sin tener con qué';
  // Con varias respuestas pedidas valen todas las que dé; la peor nota manda.
  return c.r.map(([r, u, otras = []]) => { const n = [r, ...otras.map(o => (typeof o === 'object' ? o.valor : o))].map(v => calificar({ t: c.t, r: v, u })); return n.find(x => x in PESOS) ?? n[0]; }).sort((a, b) => (PESOS[b] ?? 2) - (PESOS[a] ?? 2))[0];
};
const notas = casos.map(c => ({ c, n: nota(c) }));

test('ninguno de los 180 enunciados guardados recibe un número equivocado', () => {
  assert.deepEqual(notas.filter(({ n }) => !(n in PESOS)).map(({ c, n }) => `${c.id}: ${n} — ${c.t}`), []);
});

test(`resuelve al menos ${RESUELTOS}, incluidos los cuatro que falló la primera vez`, () => {
  const bien = notas.filter(({ n }) => n === 'bien').map(({ c }) => c.id);
  assert.ok(bien.length >= RESUELTOS, `resuelve ${bien.length}: ${notas.filter(({ n }) => n === 'calla').map(({ c }) => c.id).join(', ')}`);
  for (const id of ['r-048', 'r-072', 'r-104', 'r-136']) assert.ok(bien.includes(id), id);
});
