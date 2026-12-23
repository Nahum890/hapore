import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { EventEmitter } from 'node:events';
import { apiChatPlugin } from '../vite.config.js';
import { FICHAS, FUERA_DEL_BANCO, iaFalsa } from './ia-falsa.js';

async function callApi(body, fetchModel) {
  let handler;
  apiChatPlugin('test-key', 'test-model', { fetch: fetchModel }).configureServer({
    middlewares: { use(_path, callback) { handler = callback; } },
  });
  const req = Readable.from([JSON.stringify(body)]);
  req.method = 'POST';
  const res = new EventEmitter();
  res.headersSent = false;
  res.writableEnded = false;
  res.destroyed = false;
  res.output = '';
  res.writeHead = (status, headers) => { res.status = status; res.headers = headers; res.headersSent = true; };
  res.flushHeaders = () => {};
  res.write = chunk => { res.output += chunk; };
  res.end = (chunk = '') => { res.output += chunk; res.writableEnded = true; };
  await handler(req, res);
  return res;
}

test('el servidor manda la respuesta entera y ya revisada, nunca de a pedazos', async () => {
  const [ficha] = FICHAS, { fetch, pedidos } = iaFalsa([JSON.stringify({ tipo: 'fichas', ids: [ficha.id] }), JSON.stringify({ contesta: ficha.id, ayudan: [] })]);
  const res = await callApi({ stream: true, context: { tipo: 'charla_libre', message: FUERA_DEL_BANCO, language: 'es', history: [{ role: 'alumno', text: 'Hablábamos de fuerzas' }] } }, fetch);
  assert.equal(res.status, 200, res.output);
  assert.match(res.headers['Content-Type'], /application\/json/, 'aunque una app vieja pida transmisión');
  assert.equal(pedidos.length, 2, 'elige y después relee lo que eligió');
  assert.ok(pedidos[1].texto.includes(ficha.es));
  assert.doesNotMatch(pedidos[0].url, /stream/);
  assert.match(pedidos[0].texto, /carrera de embolsados/);
  assert.match(pedidos[0].texto, /Hablábamos de fuerzas/, 'la IA lee también lo que se venía hablando');
  const { text, fuente } = JSON.parse(res.output);
  assert.equal(fuente, 'motor');
  assert.ok(text.includes(ficha.es) && text.includes(ficha.pregunta[0]), 'se ve qué pregunta contesta la ficha');
});

test('el servidor rechaza contexto inválido antes de contactar al modelo', async () => {
  let called = false;
  const res = await callApi({ stream: true }, async () => { called = true; });
  assert.equal(res.status, 400);
  assert.equal(called, false);
});
