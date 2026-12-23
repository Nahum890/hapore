// Modo claro y oscuro: qué se elige y qué se aplica antes de pintar la página.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { CLAVE_TEMA, leerTema, resolverTema } from '../src/ui/tema.js';

const guardado = valor => ({ getItem: clave => (clave === CLAVE_TEMA ? valor : null) });

test('sin elección, o con un valor desconocido, sigue al aparato', () => {
  assert.equal(leerTema(guardado(null)), null);
  assert.equal(leerTema(guardado('violeta')), null);
  assert.equal(leerTema({ getItem() { throw new Error('bloqueado'); } }), null);
  assert.equal(resolverTema(null, true), 'oscuro');
  assert.equal(resolverTema(null, false), 'claro');
});

test('la elección de la persona manda sobre el aparato', () => {
  assert.equal(leerTema(guardado('oscuro')), 'oscuro');
  assert.equal(resolverTema('claro', true), 'claro');
  assert.equal(resolverTema('oscuro', false), 'oscuro');
});

test('el script que corre antes de pintar decide igual que la app', () => {
  const codigo = readFileSync(new URL('../public/tema.js', import.meta.url), 'utf8');
  for (const valor of [null, 'claro', 'oscuro', 'violeta']) for (const oscuro of [true, false]) {
    const html = { dataset: {}, atributos: {}, setAttribute(nombre, v) { this.atributos[nombre] = v; } };
    const entorno = { document: { documentElement: html, querySelector: () => null, querySelectorAll: () => [] }, localStorage: guardado(valor), matchMedia: () => ({ matches: oscuro }) };
    entorno.window = entorno;
    vm.runInNewContext(codigo, entorno);
    assert.equal(html.dataset.tema ?? html.atributos['data-tema'], resolverTema(leerTema(guardado(valor)), oscuro), `${valor}, aparato ${oscuro ? 'oscuro' : 'claro'}`);
  }
});
