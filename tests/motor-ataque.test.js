// 760 enunciados que escribió otra persona para hacer fallar al bot: datos de más, unidades
// mezcladas, trampas, jopara, frases al revés. Callarse está permitido; errar, no.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calificar } from './filtro/calificar.js';
import casos from './datos/ataque.json' with { type: 'json' };

// Cuántos resuelve hoy. Si baja, algo se rompió; si sube, conviene subir el número.
const RESUELTOS = 694;

const notas = casos.map(c => ({ c, nota: calificar(c) }));

test('ninguno de los 760 enunciados del ataque recibe un número equivocado', () => {
  const malos = notas.filter(({ nota }) => !['bien', 'calla', 'bien callado'].includes(nota)).map(({ c, nota }) => `${c.id}: ${nota} — ${c.t}`);
  assert.deepEqual(malos, []);
});

test(`resuelve al menos ${RESUELTOS}`, () => {
  const bien = notas.filter(({ nota }) => nota === 'bien').length;
  assert.ok(bien >= RESUELTOS, `resuelve ${bien}: ${notas.filter(({ nota }) => nota === 'calla').map(({ c }) => c.id).join(', ')}`);
});
