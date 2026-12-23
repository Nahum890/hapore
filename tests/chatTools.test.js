import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuadernoDePractica, datosDeTiro, detectIntent, faqAnswer, makePractice, offlineChatAnswer } from '../src/ai/chatTools.js';
import RuleTutorProvider from '../src/ai/RuleTutorProvider.js';

const tutor = new RuleTutorProvider();
const preguntar = (message, history = [], language = 'es') => tutor.respond({ tipo: 'charla_libre', message, history, language });

test('un tiro lo resuelve el motor, como en el cuaderno y comprobado', async () => {
  const r = await preguntar('Una pelota sale a 20 m/s con 30°, ¿cuál es el alcance?');
  assert.equal(r.widget.type, 'notebook');
  assert.equal(r.widget.answer, 'R = 35,35 m');
  assert.deepEqual(r.widget.params, { v0: 20, angle: 30, g: 9.8, h0: 0 });
  assert.match(r.message, /Lo comprobé por otro camino/);
  assert.equal(r.seguro, true);
});

test('los problemas al revés y el tiro horizontal también', async () => {
  assert.match((await preguntar('¿con qué velocidad hay que lanzar a 45° para que llegue a 40 m?')).widget.answer, /19,8 m\/s/);
  const angulos = await preguntar('¿con qué ángulo llega a 30 m si sale a 20 m/s?');
  assert.match(angulos.widget.answer, /23,65° o .*66,35°/, 'hay dos ángulos que sirven y se dicen los dos');
  assert.match((await preguntar('se lanza horizontalmente desde una mesa de 1,2 m de altura con 3 m/s, cuanto tarda en caer')).widget.answer, /0,495 s/);
});

test('detecta gráfico, simulación, 3D, comparación y práctica en español y jopara', () => {
  assert.equal(detectIntent('enseñame a dibujar el grafico de 15 m/s a 45 grados'), 'graph');
  assert.equal(detectIntent('Embo’e chéve rehai hag̃ua gráfico 15 m/s ha 45° reheve'), 'graph');
  assert.equal(detectIntent('simulá 25 m/s a 60°'), 'simulate');
  assert.equal(detectIntent('quiero verlo en 3d'), '3d');
  assert.equal(detectIntent('Embojoja 30° ha 60°'), 'compare');
  assert.equal(detectIntent('Eme’ẽ chéve peteĩ ejercicio'), 'practice');
});

test('una palabra suelta no alcanza para contestar otra cosa', () => {
  for (const [texto, intencion] of [['¿para qué sirve esto en la práctica?', 'practice'], ['mostrame el paso 2', 'simulate'], ['explicame cómo se calcula el ángulo de reflexión', 'notebook'], ['¿cómo se calcula la fuerza en una rampa de 30 grados?', 'notebook']]) {
    assert.notEqual(detectIntent(texto), intencion, texto);
  }
  for (const texto of ['graficame la velocidad de un auto que frena', 'dibujá las fuerzas de un bloque', '¿la masa cambia en la Luna?', '¿el rozamiento siempre frena?', 'me va mal en el examen de circuitos']) {
    assert.equal(offlineChatAnswer(texto, [], 'es'), null, texto);
  }
});

test('un valor de ejemplo se dice que es de ejemplo', () => {
  const sinDatos = offlineChatAnswer('quiero verlo en 3d', [], 'es');
  assert.deepEqual(sinDatos.widget.params, { v0: 20, angle: 45, g: 9.8, h0: 0 });
  assert.match(sinDatos.message, /lo puse de ejemplo: velocidad 20 m\/s y ángulo 45°/);
  const conDatos = offlineChatAnswer('simulá 25 m/s a 60°', [], 'es');
  assert.deepEqual(conDatos.widget.params, { v0: 25, angle: 60, g: 9.8, h0: 0 });
  assert.doesNotMatch(conDatos.message, /de ejemplo/);
  const mitad = offlineChatAnswer('compará 30° y 60°', [], 'es');
  assert.match(mitad.message, /lo puse de ejemplo: velocidad 20 m\/s\./);
  assert.match(mitad.message, /Suman 90°: por eso llegan igual de lejos/);
});

test('«verlo en 3D» después de un problema usa los datos de ese problema', async () => {
  const resuelto = await preguntar('Una pelota sale a 12 m/s con 50°, ¿cuál es el alcance?');
  const ver = offlineChatAnswer('quiero verlo en 3d', [{ role: 'tutor', text: resuelto.message, widget: resuelto.widget }], 'es');
  assert.equal(ver.widget.params.v0, 12);
  assert.equal(ver.widget.params.angle, 50);
  assert.doesNotMatch(ver.message, /de ejemplo/);
});

test('no dibuja un tiro que no puede existir', () => {
  for (const texto of ['simulá 25 m/s a 120°', 'graficá un tiro de 0 m/s a 45°']) {
    const r = offlineChatAnswer(texto, [], 'es');
    assert.equal(r.widget, null, texto);
    assert.match(r.message, /no hay un tiro para dibujar/, texto);
  }
});

test('lee los datos de un tiro como los lee el motor', () => {
  assert.deepEqual(datosDeTiro('sale a 72 km/h con 30°'), { v0: 20, angle: 30 });
  assert.deepEqual(datosDeTiro('en la Luna, 10 m/s a 45°'), { v0: 10, angle: 45, g: 1.62 });
});

test('corrige la respuesta de una práctica generada', () => {
  const practice = offlineChatAnswer('dame un ejercicio', [], 'gn-jopara');
  const history = [{ role: 'tutor', text: practice.message, widget: practice.widget }];
  const reply = offlineChatAnswer(String(practice.widget.problem.answer), history, 'gn-jopara');
  assert.match(reply.message, /Iporã/);
  const mal = offlineChatAnswer(String(practice.widget.problem.answer * 3), history, 'es');
  assert.match(mal.message, /Todavía no/);
  assert.equal(offlineChatAnswer('otro', history, 'es').widget.type, 'practice');
});

test('el motor llega al mismo resultado que cada práctica que se genera', () => {
  const vistos = new Set();
  for (let i = 0; i < 400; i += 1) {
    const practica = makePractice('es', i / 400), clave = JSON.stringify([practica.params, practica.problem.asked]);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const cuaderno = cuadernoDePractica(practica, 'es');
    assert.ok(cuaderno, practica.problem.text);
    const valor = Number(/=\s*([\d.,\s]+)/.exec(cuaderno.answer)[1].replace(/\s/g, '').replace(',', '.'));
    assert.ok(Math.abs(valor - practica.problem.answer) <= 0.006 * Math.max(1, practica.problem.answer), `${practica.problem.text} → ${cuaderno.answer} / ${practica.problem.answer}`);
  }
  assert.ok(vistos.size > 20);
});

test('las preguntas frecuentes de tiro no afirman de más', () => {
  assert.match(faqAnswer('¿la velocidad es cero en el punto más alto de un tiro?', 'es'), /Si es vertical, derecho para arriba, ahí su velocidad es cero/);
  assert.match(faqAnswer('¿qué pasa con el alcance si duplico la velocidad?', 'es'), /se multiplican por 4/);
  assert.equal(faqAnswer('¿qué pasa si triplico la velocidad del lanzamiento?', 'es'), null, 'sabe del doble, no del triple');
  assert.equal(faqAnswer('¿pesa más una pelota de 2 kg que una de 1 kg?', 'es'), null);
  assert.equal(offlineChatAnswer('¿por qué 45° es el mejor ángulo para el alcance?', [], 'es').seguro, false, 'se encontró por parecido: la IA puede afinar');
});
