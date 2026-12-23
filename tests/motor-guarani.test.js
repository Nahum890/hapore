// La app habla jopara primero: un enunciado en guaraní tiene que recibir el mismo
// cuidado que uno en castellano. Acá, 136 enunciados (cincuenta con trampa) y lo
// que pasa cuando hay una palabra que el motor no conoce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respuestaDelMotor } from '../src/ai/motor/bot.js';
import { leerMensaje } from '../src/ai/motor/conversar.js';
import Tutor from '../src/ai/RuleTutorProvider.js';
import { calificar } from './filtro/calificar.js';
import casos from './datos/guarani.json' with { type: 'json' };

const RESUELTOS = 106;
const responde = t => respuestaDelMotor(t, 'gn-jopara', () => ({ nombre: 'x', cita: '' }), []);
const notas = casos.map(c => ({ c, nota: calificar({ ...c, gn: true }) }));

test('ningún enunciado en guaraní recibe un número equivocado', () => {
  assert.deepEqual(notas.filter(({ nota }) => !['bien', 'calla', 'bien callado'].includes(nota)).map(({ c, nota }) => `${nota} — ${c.t}`), []);
});

test(`en guaraní resuelve al menos ${RESUELTOS}`, () => {
  const bien = notas.filter(({ nota }) => nota === 'bien').length;
  assert.ok(bien >= RESUELTOS, `resuelve ${bien}: ${notas.filter(({ nota }) => nota === 'calla').map(({ c }) => c.t).join(' | ')}`);
});

test('aravo es la hora, aravo’i el minuto y aravo’ive el segundo', () => {
  for (const [dicho, segundos] of [['3 aravo’ive', 3], ['30 aravo’i', 1800], ['mbohapy aravo', 10800], ['mokõi aravo ha mbyte', 9000], ['mbyte aravo', 1800], ['mokõipa po segundo', 25], ['pakõi segundo', 12], ['mokõisa segundo', 200]]) {
    const l = leerMensaje(`Peteĩ auto oho 10 m/s-pe ${dicho} aja. ¿Mboy metro oho?`);
    assert.equal(l.de('T')[0]?.si, segundos, dicho);
    assert.equal(responde(`Peteĩ auto oho 10 m/s-pe ${dicho} aja. ¿Mboy metro oho?`).motor.c.resultados[0].valor, segundos * 10, dicho);
  }
});

test('una palabra en guaraní que no conoce frena el resultado y la nombra', () => {
  for (const [t, palabra] of [
    ['Peteĩ auto oho 20 m/s-pe ha oñemoporãi 5 segundo aja. ¿Mboy metro oho?', 'oñemoporãi'],
    ['Peteĩ auto oho 20 m/s-pe ha oñembotapykue 5 segundo. ¿Mboy metro oho?', 'oñembotapykue'],
    ['Peteĩ ita iñambue ha ho’a 5 segundo aja. ¿Mba’e velocidad-pe og̃uahẽ?', 'iñambue'],
    ['Peteĩ caja 10 kg oñemyaña 50 N reheve ha ndoikuaái. ¿Mba’épa iaceleración?', 'ndoikuaái'],
  ]) {
    const x = responde(t);
    assert.equal(x.estado, 'duda', t);
    assert.ok(x.message.includes(`«${palabra}»`), `${t} → ${x.message}`);
    assert.ok(x.releer, 'la IA lo puede releer');
  }
});

test('después de un enunciado que no entendió, la charla no inventa un resultado', async () => {
  const tutor = new Tutor(), primero = 'Peteĩ auto oho 20 m/s-pe ha oñemoporãi 5 segundo aja. ¿Mboy metro oho?';
  const history = [{ role: 'user', content: primero }, { role: 'assistant', content: (await tutor.respond({ tipo: 'charla_libre', message: primero, history: [], language: 'gn-jopara' })).message }];
  for (const message of ['¿Ha 10 segundo ramo?', '¿Y si fueran 10 s?', '¿Cuánto da?', 'Mba’épa resultado?']) {
    const r = await tutor.respond({ tipo: 'charla_libre', message, history, language: 'gn-jopara' });
    assert.doesNotMatch(r.message, /Resultado: /, `${message} → ${r.message}`);
  }
});
