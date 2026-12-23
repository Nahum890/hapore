// La regla del tutor: nada llega al estudiante sin que lo compruebe la app. Acá la
// IA es de mentira y a veces se equivoca a propósito.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createApiChatHandler } from '../src/server/apiChatHandler.js';
import LocalAIProvider from '../src/ai/LocalAIProvider.js';
import { mismoProblema, mostrarFichas } from '../src/ai/revision.js';
import { crearIA } from '../src/server/proveedoresIA.js';
import { FICHAS, FUERA_DEL_BANCO, iaFalsa } from './ia-falsa.js';

const [ficha, otra] = FICHAS;
// El motor entiende los datos, pero no qué se pide: contesta «me falta…».
const JERGA = 'ché la moto venía a 72 km/h, clavó los frenos y en 5 s quedó muerta, tirame cuánto le bajó la rapidez por segundo';
const PNG = 'iVBORw0KGgo=';
const elige = (...ids) => JSON.stringify({ tipo: 'fichas', ids }), sirve = (contesta, ...ayudan) => JSON.stringify({ contesta, ayudan });

async function pedir(respuestas, contexto, { image, opciones = {} } = {}) {
  const ia = iaFalsa(respuestas);
  let cuota = 0;
  const handler = createApiChatHandler('gemini-de-mentira', 'gemini-3.8-flash', { consumeQuota: () => { cuota += 1; return true; }, fetch: ia.fetch, ...opciones });
  const context = { tipo: 'charla_libre', language: 'es', history: [], ...contexto };
  const req = Object.assign(new EventEmitter(), { method: 'POST', body: { message: context.message, context, ...(image ? { image } : {}) }, headers: {}, socket: { remoteAddress: '127.0.0.1' } });
  const res = Object.assign(new EventEmitter(), { headersSent: false, writableEnded: false, destroyed: false, body: '', writeHead(status) { this.status = status; this.headersSent = true; }, write(x) { this.body += x; return true; }, end(x = '') { this.body += x; this.writableEnded = true; }, flushHeaders() {} });
  await handler(req, res);
  return { status: res.status, datos: JSON.parse(res.body), pedidos: ia.pedidos, cuota };
}

test('un problema con datos lo contesta el motor: ni IA ni consulta gastada', async () => {
  const r = await pedir(['no debería llamarse'], { message: 'Un auto pasa de 0 a 20 m/s en 5 s. ¿Cuál es su aceleración?' });
  assert.equal(r.status, 200);
  assert.match(r.datos.text, /a = 4 m\/s²/);
  assert.equal(r.datos.fuente, 'motor');
  assert.equal(r.pedidos.length, 0);
  assert.equal(r.cuota, 0);
});

test('sin ninguna clave, el motor sigue contestando y lo demás avisa', async () => {
  const handler = createApiChatHandler('', '', { consumeQuota: () => true, fetch: async () => { throw new Error('no hay a quién llamar'); } });
  const correr = async message => { const res = Object.assign(new EventEmitter(), { body: '', writeHead(s) { this.status = s; }, end(x = '') { this.body += x; } }); await handler(Object.assign(new EventEmitter(), { method: 'POST', headers: {}, socket: {}, body: { message, context: { message, tipo: 'charla_libre', language: 'es' } } }), res); return res; };
  assert.equal((await correr('Un auto pasa de 0 a 20 m/s en 5 s. ¿Cuál es su aceleración?')).status, 200);
  assert.equal((await correr(FUERA_DEL_BANCO)).status, 503);
});

test('la IA elige una ficha, la relee entera y se ve qué pregunta contesta', async () => {
  const r = await pedir([elige(ficha.id, otra.id), sirve(ficha.id)], { message: FUERA_DEL_BANCO });
  assert.equal(r.status, 200);
  assert.equal(r.datos.text, `Te contesto esta pregunta: «${ficha.pregunta[0]}»\n\n${ficha.es}`);
  assert.ok(r.pedidos[1].texto.includes(ficha.es) && r.pedidos[1].texto.includes(otra.es), 'en la segunda lectura ve las fichas enteras');
  const guarani = await pedir([elige(ficha.id), sirve(ficha.id)], { message: FUERA_DEL_BANCO, language: 'gn-jopara' });
  assert.ok(guarani.datos.text.endsWith(ficha.gn));
});

test('si ninguna ficha contesta justo lo que preguntó, se dice y se muestran las que ayudan', async () => {
  const r = await pedir([elige(ficha.id, otra.id), sirve(null, otra.id)], { message: FUERA_DEL_BANCO });
  assert.equal(r.status, 200);
  assert.match(r.datos.text, /^No tengo una respuesta justa para eso/);
  assert.ok(r.datos.text.includes(otra.es) && !r.datos.text.includes(ficha.es));
  assert.deepEqual([r.datos.fichas, r.datos.justa], [[otra.id], false]);
});

test('lo que la IA inventa no sale del servidor', async () => {
  const casos = {
    'una ficha que no existe': [elige('agujeros-negros')],
    'contesta en vez de elegir': ['¡Claro! La respuesta es 42 m/s.'],
    'al releerlas, ninguna sirve': [elige(ficha.id), sirve(null)],
    'aprueba una que no había elegido': [elige(ficha.id), sirve(otra.id, otra.id)],
    'explica en la segunda lectura': [elige(ficha.id), 'En la Luna no hay gravedad, por eso los astronautas flotan.'],
    'un problema que el estudiante no puso': [JSON.stringify({ tipo: 'problema', enunciado: 'La velocidad inicial es 90 km/h. La velocidad final es 0 m/s. El tiempo es 5 s. ¿Cuál es la aceleración?' })],
  };
  for (const [nombre, respuestas] of Object.entries(casos)) {
    const r = await pedir(respuestas, { message: FUERA_DEL_BANCO });
    assert.equal(r.status, 422, nombre);
    assert.equal(r.datos.codigo, 'sin-verificar', nombre);
    assert.equal(r.datos.text, undefined, nombre);
    assert.doesNotMatch(JSON.stringify(r.datos), /42 m|agujeros|no hay gravedad|90 km/, nombre);
  }
});

test('aunque la IA agregue texto alrededor, el estudiante solo ve la ficha', async () => {
  const r = await pedir([`Claro, te ayudo: ${elige(ficha.id)} Además, lo pesado siempre cae más rápido.`, `${sirve(ficha.id)} y la gravedad es 12 m/s²`], { message: FUERA_DEL_BANCO });
  assert.equal(r.status, 200);
  assert.equal(r.datos.text, mostrarFichas([ficha.id], true, 'es'));
});

test('la IA traduce un problema escrito en jerga y la cuenta la hace el motor', async () => {
  const enunciado = 'La velocidad inicial es 72 km/h. La velocidad final es 0 m/s. El tiempo es 5 s. ¿Cuál es la aceleración?';
  const r = await pedir([JSON.stringify({ tipo: 'problema', enunciado })], { message: JERGA });
  assert.equal(r.pedidos.length, 1);
  assert.equal(r.status, 200, JSON.stringify(r.datos));
  assert.match(r.datos.text, /Entendí esto: «La velocidad inicial es 72 km\/h/);
  assert.match(r.datos.text, /a = −4 m\/s²/);
  assert.deepEqual(r.datos.lectura, { origen: 'mensaje', enunciado, dudas: '', confirmar: false });
});

test('si la IA le cambia un número o no sabe, queda lo que dijo el motor', async () => {
  for (const respuesta of [{ tipo: 'problema', enunciado: 'La velocidad inicial es 90 km/h. La velocidad final es 0 m/s. El tiempo es 5 s. ¿Cuál es la aceleración?' }, { tipo: 'nada' }]) {
    const r = await pedir([JSON.stringify(respuesta)], { message: JERGA });
    assert.equal(r.status, 200);
    assert.equal(r.datos.fuente, 'motor');
    assert.match(r.datos.text, /72 km\/h y 5 s/);
    assert.doesNotMatch(r.datos.text, /90|a = /);
  }
});

test('si la IA le agrega algo al problema, primero se pregunta', async () => {
  const r = await pedir([JSON.stringify({ tipo: 'problema', enunciado: 'Un cuerpo parte del reposo. La aceleración es 3 m/s². El tiempo es 4 s. ¿Cuál es la velocidad final?' })], { message: 'tirame con qué rapidez termina uno que mete 3 m/s² durante 4 s, dale' });
  assert.equal(r.pedidos.length, 1);
  assert.match(r.datos.text, /¿Es así\?/);
  assert.doesNotMatch(r.datos.text, /12 m\/s/, 'todavía no se resuelve');
});

test('si el problema reescrito tampoco se puede resolver, vale lo que dijo el motor', async () => {
  const r = await pedir([JSON.stringify({ tipo: 'problema', enunciado: 'Una moto va a 72 km/h. Frena en 5 s. ¿Cuál es la masa?' })], { message: JERGA });
  assert.equal(r.datos.fuente, 'motor');
  assert.doesNotMatch(r.datos.text, /Entendí esto/);
  assert.equal(r.datos.gastada, true, 'la app se entera de que se usó una consulta');
});

test('de una foto se copia el enunciado y resuelve el motor, aunque la IA traiga otro resultado', async () => {
  const r = await pedir(['ENUNCIADO: Un cuerpo de 4 kg recibe una fuerza de 20 N. ¿Qué aceleración tiene?\nDUDAS: ninguna\nRESPUESTA: a = 80 m/s²'], { message: 'resolveme esto' }, { image: { mimeType: 'image/png', data: PNG } });
  assert.equal(r.status, 200, JSON.stringify(r.datos));
  assert.match(r.datos.text, /Leí esto en tu foto: «Un cuerpo de 4 kg/);
  assert.match(r.datos.text, /a = 5 m\/s²/);
  assert.doesNotMatch(r.datos.text, /80 m/);
  const dudosa = await pedir(['ENUNCIADO: Un cuerpo de 4 kg recibe una fuerza de 20 N. ¿Qué aceleración tiene?\nDUDAS: no sé si dice 4 o 9 kg'], { message: 'resolveme esto' }, { image: { mimeType: 'image/png', data: PNG } });
  assert.match(dudosa.datos.text, /4 o 9 kg/);
  assert.match(dudosa.datos.text, /¿Es así\?/);
  assert.doesNotMatch(dudosa.datos.text, /5 m\/s²/);
});

test('con NVIDIA y Gemini, si uno falla contesta el otro', async () => {
  const caida = () => new Response('', { status: 500 }), buenas = [elige(ficha.id), sirve(ficha.id)];
  const ia = { pedidos: [] };
  const r = await pedir([], { message: FUERA_DEL_BANCO }, { opciones: { nvidia: { clave: 'nvidia-de-mentira' }, fetch: async (url, opciones) => { ia.pedidos.push({ url: String(url), headers: opciones.headers }); if (String(url).includes('nvidia')) return caida(); return Response.json({ candidates: [{ content: { parts: [{ text: buenas.shift() }] }, finishReason: 'STOP' }] }); } } });
  assert.equal(r.status, 200, JSON.stringify(r.datos));
  assert.ok(ia.pedidos.length >= 2);
  assert.match(ia.pedidos[0].url, /^https:\/\/integrate\.api\.nvidia\.com\//, 'primero NVIDIA');
  assert.equal(ia.pedidos[0].headers.Authorization, 'Bearer nvidia-de-mentira');
  assert.match(ia.pedidos.at(-1).url, /generativelanguage\.googleapis\.com/);
  assert.doesNotMatch(JSON.stringify(r.datos), /de-mentira/);
});

test('la app vuelve a comprobar lo que manda el servidor', async () => {
  const contestar = datos => new LocalAIProvider({ fetch: async () => Response.json(datos) }).respond({ tipo: 'charla_libre', language: 'es', message: datos.para ?? FUERA_DEL_BANCO });
  const escrita = await contestar({ text: 'Un cuerpo pesado siempre cae más rápido que uno liviano, por eso llega antes.', fuente: 'nvidia' });
  assert.equal(escrita.source, 'rules');
  assert.equal(escrita.reason, 'unverified');
  assert.doesNotMatch(escrita.message, /siempre cae más rápido/);
  const inexistente = await contestar({ text: ficha.es, fuente: 'motor', fichas: ['ficha-que-no-existe'], justa: true });
  assert.equal(inexistente.reason, 'unverified');
  const cambiada = await contestar({ para: JERGA, text: 'a = −5 m/s²', fuente: 'nvidia', lectura: { origen: 'mensaje', enunciado: 'La velocidad inicial es 90 km/h. La velocidad final es 0 m/s. El tiempo es 5 s. ¿Cuál es la aceleración?' } });
  assert.equal(cambiada.source, 'rules');
  assert.doesNotMatch(cambiada.message, /−5 m|90/);
  const buena = await contestar({ para: JERGA, text: 'cualquier cosa: a = 99 m/s²', fuente: 'nvidia', lectura: { origen: 'mensaje', enunciado: 'La velocidad inicial es 72 km/h. La velocidad final es 0 m/s. El tiempo es 5 s. ¿Cuál es la aceleración?' } });
  assert.equal(buena.source, 'nvidia');
  assert.equal(buena.reason, 'read-by-ai');
  assert.match(buena.message, /a = −4 m\/s²/, 'la cuenta es del motor de este aparato, no del texto que llegó');
  assert.doesNotMatch(buena.message, /99/);
});

test('mismoProblema: los números del estudiante no se tocan', () => {
  const dicho = 'voy a 72 km/h y paro en 5 s';
  assert.equal(mismoProblema(dicho, 'La velocidad inicial es 72 km/h. La velocidad final es 0 m/s. El tiempo es 5 s. ¿Cuál es la aceleración?'), 'igual');
  assert.equal(mismoProblema(dicho, 'La velocidad inicial es 20 m/s. El tiempo es 5 s. ¿Qué distancia recorre al frenar?'), 'igual', '72 km/h son 20 m/s');
  assert.equal(mismoProblema(dicho, 'La velocidad inicial es 75 km/h. El tiempo es 5 s. ¿Cuál es la aceleración?'), null);
  assert.equal(mismoProblema(dicho, 'La velocidad inicial es 72 km/h. El tiempo es 5 s. La masa es 2 kg. ¿Cuál es la fuerza?'), null, 'inventó la masa');
  assert.equal(mismoProblema('le meto 20 a uno de 4 kg', 'La fuerza es 20 N. La masa es 4 kg. ¿Cuál es la aceleración?'), 'confirmar', 'le puso la unidad');
  assert.equal(mismoProblema('empujo 4 kg con 20 N', 'La fuerza es 20 N. La masa es 4 kg. No hay rozamiento porque el piso es liso. ¿Cuál es la aceleración?'), 'confirmar', 'agregó que es liso');
});

test('un pedido trabado se repite y vale el primero que contesta', async () => {
  let pedidos = 0;
  const ia = crearIA({ nvidia: { clave: 'nvidia-de-mentira' }, repuestoMs: 20, fetch: (url, { signal }) => { pedidos += 1; return pedidos === 1 ? new Promise((_, no) => { signal.addEventListener('abort', () => no(signal.reason)); }) : Promise.resolve(Response.json({ choices: [{ message: { content: 'listo' }, finish_reason: 'stop' }] })); } });
  assert.equal((await ia.escribir({ sistema: 'x', texto: 'y' })).texto, 'listo');
  assert.equal(pedidos, 2);
});
