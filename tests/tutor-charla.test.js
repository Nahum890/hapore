// La charla que sigue a una respuesta: «dale», «dame un ejemplo», «no entendí»…
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RuleTutorProvider from '../src/ai/RuleTutorProvider.js';
import { CONCEPTOS } from '../src/ai/motor/conceptos.js';
import { translate } from '../src/i18n/messages.js';

async function charla(language, ...mensajes) {
  const tutor = new RuleTutorProvider(), history = [], respuestas = [];
  for (const message of mensajes) {
    const r = await tutor.respond({ tipo: 'charla_libre', message, history: history.slice(-8), language });
    respuestas.push(r);
    history.push({ role: 'user', text: message }, { role: 'tutor', text: r.message, ...(r.widget ? { widget: r.widget } : {}) });
  }
  return respuestas;
}
const PERDIDO = /No tengo una respuesta segura|Ndarekói peteĩ ñembohovái segúro/;

test('después de una ficha, «contame más» trae el tema; después, un ejemplo resuelto', async () => {
  const [, tema, ejemplo] = await charla('es', '¿qué es la inercia?', 'contame más', 'más');
  assert.match(tema.message, /^Leyes de Newton/);
  assert.match(ejemplo.message, /Un ejemplo de/);
  assert.match(ejemplo.message, /Resolución/);
});

test('«dame un ejemplo» trae uno resuelto del tema que se venía hablando', async () => {
  for (const [idioma, pregunta, pedido] of [['es', '¿qué es la inercia?', 'dame un ejemplo'], ['es', '¿qué es la presión?', '¿por ejemplo?'], ['es', '¿qué es el MRU?', 'un ejemplo porfa'], ['gn-jopara', '¿mba’épa la inercia?', 'eme’ẽ peteĩ techapyrã'], ['es', 'hola', 'dame un ejemplo de MRUV']]) {
    const r = (await charla(idioma, pregunta, pedido)).at(-1);
    assert.equal(r.seguro, true, `${pregunta} → ${pedido}`);
    assert.match(r.message, idioma === 'es' ? /Un ejemplo de[\s\S]*Resolución/ : /techapyrã[\s\S]*Resolución/, pedido);
  }
  const otros = await charla('es', '¿qué es la potencia?', 'dame un ejemplo', 'otro');
  assert.match(otros[2].message, /Un ejemplo de/, '«otro» es otro ejemplo');
});

test('«no entendí» no repite lo mismo ni pierde el tema', async () => {
  for (const [idioma, pregunta, dicho] of [['es', '¿qué es la inercia?', 'no entendí'], ['es', '¿qué es la presión?', 'no entiendo nada'], ['es', '¿qué es el momento de una fuerza?', 'explicame más fácil'], ['es', '¿qué es la inercia?', 'explicame de otra forma'], ['gn-jopara', '¿mba’épa la inercia?', 'ndaikũmbýi'], ['gn-jopara', '¿mba’épa la inercia?', 'ndantendéi']]) {
    const [primera, r] = await charla(idioma, pregunta, dicho);
    assert.doesNotMatch(r.message, PERDIDO, dicho);
    assert.notEqual(r.message, primera.message, dicho);
    assert.match(r.message, idioma === 'es' ? /¿Qué palabra o qué parte/ : /¿Mba’e ñe’ẽ térã mba’e parte/, dicho);
  }
});

test('«dale» después del resumen da un ejercicio para probar', async () => {
  const r = (await charla('es', '¿qué es la inercia?', 'dale', 'dale')).at(-1);
  assert.equal(r.widget.type, 'topic-exercise');
});

test('un «¿por qué?» suelto no se contesta como si se supiera: se avisa y queda para la IA', async () => {
  const r = (await charla('es', '¿qué es la inercia?', '¿por qué?')).at(-1);
  assert.notEqual(r.seguro, true);
  assert.match(r.message, /No tengo una respuesta justa para eso/);
});

test('una pregunta nueva que empieza con «si…» o «más…» no recibe el resumen del tema anterior', async () => {
  for (const pregunta of ['si tiro una piedra re fuerte para arriba en marte qué pasa después', 'más rápido va el que tiene zapatillas nuevas o viejas', 'si me subo a un árbol peso menos que en el piso o es igual']) {
    const r = (await charla('es', '¿qué es la inercia?', pregunta)).at(-1);
    assert.doesNotMatch(r.message, /^Leyes de Newton/, pregunta);
  }
});

test('el tema sigue aunque en el medio haya un mensaje que no se entendió', async () => {
  const r = (await charla('es', '¿qué es la inercia?', 'asdkj qwe', 'dame un ejemplo')).at(-1);
  assert.match(r.message, /Un ejemplo de/);
});

test('todo lo que la app sugiere preguntar tiene una respuesta justa', async () => {
  const tutor = new RuleTutorProvider(), mal = [];
  const sugeridas = [
    ...['s1', 's2', 's3', 's4', 's5', 's6'].flatMap(k => ['es', 'gn-jopara'].map(l => [l, translate(l, `chatw.${k}`)])),
    ...CONCEPTOS.flatMap(c => [['es', c.pregunta[0]], ['gn-jopara', c.pregunta[1]]]),
    ['es', '¿qué es la ley de Ohm?'], ['es', 'dame un ejercicio de MRU'], ['es', '¿qué temas hay?'], ['es', '¿qué podés hacer?'],
    ['gn-jopara', '¿mba’épa ley de Ohm?'], ['gn-jopara', 'eme’ẽ peteĩ ejercicio MRU'], ['gn-jopara', '¿mba’e tema oĩ?'], ['gn-jopara', '¿mba’épa ikatu rejapo?'],
    ['es', 'un ejercicio de leyes de Newton'], ['gn-jopara', 'peteĩ ejercicio Newton ley-kuéra'], ['gn-jopara', 'peteĩ techapyrã'],
  ];
  for (const [language, message] of sugeridas) {
    const history = message === 'peteĩ techapyrã' ? [{ role: 'tutor', text: '…', widget: { type: 'topic', topicId: 'mru' } }] : [];
    const r = await tutor.respond({ tipo: 'charla_libre', message, history, language });
    if (r.seguro !== true || r.releer) mal.push(`${language}: ${message} → ${r.message.slice(0, 80)}`);
  }
  assert.deepEqual(mal, []);
});

test('la pregunta de una ficha en jopara trae esa ficha en jopara', async () => {
  const tutor = new RuleTutorProvider(), mal = [];
  for (const c of CONCEPTOS.filter(x => !['saludo', 'gracias'].includes(x.clase))) {
    const r = await tutor.respond({ tipo: 'charla_libre', message: c.pregunta[1], history: [], language: 'gn-jopara' });
    if (!r.message.includes(c.gn.slice(0, 40))) mal.push(`${c.id}: ${c.pregunta[1]} → ${r.message.slice(0, 80)}`);
  }
  assert.deepEqual(mal, []);
});
