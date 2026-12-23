// Una pregunta nueva se contesta igual sola que después de un problema. Y lo que sí sigue
// al problema («¿por qué se divide?», «¿y en km/h?») se contesta con ese problema.
import test from 'node:test';
import assert from 'node:assert/strict';
import { topicTutorAnswer } from '../src/ai/topicTutor.js';
import { CONCEPTOS } from '../src/ai/motor/conceptos.js';

const PREVIOS = [
  ['es', 'Un auto pasa de 10 m/s a 25 m/s en 5 s. ¿Cuál es la aceleración?'],
  ['es', 'Se empuja una caja de 10 kg con 50 N y el rozamiento es de 20 N. ¿Qué aceleración tiene?'],
  ['es', 'Se empuja una caja con 50 N. ¿Qué aceleración tiene?'],
  ['gn-jopara', 'Peteĩ auto oho 20 m/s-pe ha ofrena 4 m/s²-pe opyta peve. ¿Mboy tiempopa otarda?'],
];
const historia = ([lang, texto]) => [{ role: 'alumno', text: texto }, { role: 'tutor', text: topicTutorAnswer(texto, [], lang).message, widget: { type: 'topic' } }];
// Pedidos de ayuda sin tema: después de un problema es mejor explicar ese problema.
const GENERALES = /^ayuda-/;

for (const previo of PREVIOS) test(`cada pregunta de las fichas se contesta igual después de: ${previo[1].slice(0, 40)}…`, () => {
  const history = historia(previo), lang = previo[0], distintas = [];
  for (const c of CONCEPTOS) {
    if (GENERALES.test(c.id)) continue;
    const texto = c.pregunta?.[lang === 'es' ? 0 : 1];
    if (!texto) continue;
    const sola = topicTutorAnswer(texto, [], lang)?.message, seguida = topicTutorAnswer(texto, history, lang)?.message;
    if (sola !== seguida) distintas.push(`${c.id}: ${texto} → ${String(seguida).replace(/\s+/g, ' ').slice(0, 70)}`);
  }
  assert.deepEqual(distintas, []);
});

test('una pregunta de otra cosa, aunque no tenga ficha, no recibe la explicación del problema anterior', () => {
  const history = historia(PREVIOS[0]);
  for (const texto of ['¿Por qué los perros mueven la cola?', 'No entiendo la ley de Ohm', '¿Por qué flotan los barcos de hierro?', '¿Cuál es la velocidad de la Tierra alrededor del Sol?', 'explicame el principio de Pascal', '¿Por qué se oxida el hierro?'])
    assert.doesNotMatch(topicTutorAnswer(texto, history, 'es')?.message ?? '', /Vamos despacio|25 − 10|10 m\/s, 25 m\/s/, texto);
});

test('lo que sí sigue al problema se contesta con ese problema', () => {
  const history = historia(PREVIOS[0]);
  for (const [texto, dice] of [
    ['¿por qué?', /25 − 10/], ['no entiendo', /25 − 10/], ['no entendí nada', /25 − 10/], ['¿por qué se divide?', /25 − 10/], ['¿por qué restaste?', /25 − 10/],
    ['¿de dónde sale ese número?', /25 − 10/], ['explicame de nuevo', /25 − 10/], ['no entiendo el paso 1', /25 − 10/], ['no entiendo la fórmula', /25 − 10/], ['¿por qué da 3?', /25 − 10/],
    ['¿por qué usaste esa fórmula?', /25 − 10/], ['no me sale la cuenta', /25 − 10/], ['¿por qué la aceleración da 3 m/s²?', /25 − 10|3 m\/s²/], ['¿estás seguro?', /3 m\/s²/],
    ['¿y la distancia?', /87,5 m/], ['¿y cuánto recorre?', /87,5 m/], ['¿y si tarda 10 s?', /1,5 m\/s²/], ['¿qué distancia recorre?', /87,5 m/],
  ]) assert.match(topicTutorAnswer(texto, history, 'es')?.message ?? '', dice, texto);
  const enGuarani = historia(PREVIOS.at(-1));
  assert.match(topicTutorAnswer('¿mboy distancia-pa oguata?', enGuarani, 'gn-jopara')?.message ?? '', /50 m/);
  for (const texto of ['¿mba’ére?', 'nantendéi', 'emyesakã jey chéve', 'nantendéi mba’éichapa rejapo', '¿mba’ére redividi?']) assert.match(topicTutorAnswer(texto, enGuarani, 'gn-jopara')?.message ?? '', /0 − 20/, texto);
});
