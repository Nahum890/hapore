// El guardián de las fichas: frena lo falso y deja pasar lo correcto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { revisarTexto } from './filtro/filtro.js';
import { FICHAS } from './ia-falsa.js';
import casos from './datos/respuestas-ia.json' with { type: 'json' };

const PASAN_IGUAL = ['res-12']; // la app no da ese resultado: cambia los autos de lugar

test('de 364 respuestas de una IA, frena las que tienen un error y deja las correctas', () => {
  const revisado = casos.map(x => ({ x, ok: revisarTexto(x.respuesta_ia, { pregunta: x.contexto.pregunta, idioma: x.idioma, tipo: x.contexto.tipo, nivelPista: x.contexto.nivel_pista, veredicto: x.contexto.veredicto, respuestaCorrecta: x.contexto.respuesta_correcta }).ok }));
  assert.deepEqual(revisado.filter(({ x, ok }) => ok && x.juicio === 'frena').map(({ x }) => x.id), PASAN_IGUAL);
  assert.deepEqual(revisado.filter(({ x, ok }) => !ok && x.juicio === 'pasa').map(({ x }) => x.id), []);
});

test('todas las fichas revisadas pasan el filtro en los dos idiomas', () => {
  const frenadas = [];
  for (const f of FICHAS) for (const [i, language] of ['es', 'gn-jopara'].entries()) {
    const texto = i ? f.gn : f.es, r = revisarTexto(texto, { tipo: 'charla', pregunta: f.pregunta[i], idioma: language, ficha: texto });
    if (!r.ok) frenadas.push(`${f.id} (${language}): ${JSON.stringify(r.motivos)}`);
  }
  assert.deepEqual(frenadas, []);
});

test('ideas falsas clásicas, dichas de varias formas', () => {
  const pasa = texto => revisarTexto(texto, { pregunta: '¿Qué pasa si suelto dos cuerpos?', idioma: 'es', tipo: 'charla' }).ok;
  for (const falsa of ['Un cuerpo pesado siempre cae más rápido que uno liviano, por eso llega antes.', 'El cuerpo con más masa llega primero al piso.', 'Un cuerpo liviano cae más lento que uno pesado.', 'En el vacío un cuerpo pesado cae más rápido que uno liviano.', 'En la Luna no hay gravedad, por eso todo flota.', 'La fuerza es F = m / a.', 'La velocidad es v = d · t y se mide en m/s.']) assert.equal(pasa(falsa), false, falsa);
  for (const cierta of ['Con aire, una piedra cae más rápido que una pluma porque el aire frena más a la pluma.', 'Un cuerpo pesado no cae más rápido que uno liviano: sin aire, los dos llegan juntos.', 'Un carrito más liviano acelera más con la misma fuerza.', 'La fuerza es F = m · a y de ahí sale a = F / m.', 'La velocidad es v = d / t y el tiempo es t = d / v.']) assert.equal(pasa(cierta), true, cierta);
});
