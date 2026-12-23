import test from 'node:test';
import assert from 'node:assert/strict';
import { OPEN_PAGES, PAGES, formatRoute, homeRoute, parseRoute } from '../src/utils/appRoute.js';
import { ROUTE_IDS } from '../src/curriculum/route.js';

const at = (hash, role) => { const { page, id, moment } = parseRoute(hash, role); return [page, id, moment]; };

test('sin dirección o con una desconocida, cada quien cae en su inicio', () => {
  for (const hash of ['', '#', '#/', '#/cualquiera', '#/<script>', '#/%E0%A4%A', '#/__proto__', '#/constructor']) {
    assert.deepEqual(at(hash, 'alumno'), ['camino', null, null], hash);
    assert.deepEqual(at(hash, 'maestro'), ['hoy', null, null], hash);
  }
  assert.equal(homeRoute('maestro').page, 'hoy');
});

test('cada contenido y momento tiene su dirección, y vuelve igual', () => {
  for (const id of ROUTE_IDS) {
    for (const moment of [null, 'explora', 'caso', 'entende', 'practica', 'comproba']) {
      const hash = formatRoute({ page: 'camino', id, moment });
      assert.deepEqual(at(hash, 'alumno'), ['camino', id, moment], hash);
    }
    assert.deepEqual(at(formatRoute({ page: 'proyectar', id }), 'maestro'), ['proyectar', id, null]);
    assert.deepEqual(at(formatRoute({ page: 'biblioteca', id }), 'maestro'), ['biblioteca', id, null]);
  }
});

test('un contenido que no existe lleva a la lista y no a una pantalla vacía', () => {
  assert.deepEqual(at('#/camino/no-existe/practica', 'alumno'), ['camino', null, null]);
  assert.deepEqual(at('#/camino/toString', 'alumno'), ['camino', null, null]);
  assert.deepEqual(at('#/proyectar/no-existe', 'maestro'), ['hoy', null, null]);
  assert.deepEqual(at('#/camino/mru/inventado', 'alumno'), ['camino', 'mru', null]);
});

test('los enlaces de la versión anterior siguen sirviendo', () => {
  assert.deepEqual(at('#/temas/mru/practicar', 'alumno'), ['camino', 'mru', 'practica']);
  assert.deepEqual(at('#/temas/movimiento-parabolico/simulador', 'alumno'), ['camino', 'movimiento-parabolico', 'explora']);
  assert.deepEqual(at('#/temas/equilibrio', 'alumno'), ['camino', 'momento', null]);
  assert.deepEqual(at('#/temas/hidrostatica', 'alumno'), ['camino', 'pascal', null]);
  assert.deepEqual(at('#/repasar', 'alumno'), ['mochila', 'tarjetas', null]);
  assert.deepEqual(at('#/tutor', 'alumno'), ['ayuda', null, null]);
  assert.deepEqual(at('#/aula', 'alumno'), ['clase', null, null]);
  assert.deepEqual(at('#/aula', 'maestro'), ['grupo', null, null]);
  assert.deepEqual(at('#/mensajes', 'maestro'), ['mensajes', null, null]);
});

test('un enlace del otro rol lleva al lugar equivalente', () => {
  assert.deepEqual(at('#/camino/mru/practica', 'maestro'), ['biblioteca', 'mru', null]);
  assert.deepEqual(at('#/mochila/tarjetas', 'maestro'), ['biblioteca', null, null]);
  assert.deepEqual(at('#/clase', 'maestro'), ['grupo', null, null]);
  assert.deepEqual(at('#/biblioteca/mru', 'alumno'), ['camino', 'mru', null]);
  assert.deepEqual(at('#/mensajes', 'alumno'), ['clase', null, null]);
  for (const page of ['hoy', 'grupo', 'crear', 'proyectar']) assert.equal(at(`#/${page}`, 'alumno')[0], 'camino');
});

test('las herramientas aceptan solo nombres simples', () => {
  assert.deepEqual(at('#/crear/reuniones', 'maestro'), ['crear', 'reuniones', null]);
  assert.deepEqual(at('#/grupo/analisis', 'maestro'), ['grupo', 'analisis', null]);
  assert.deepEqual(at('#/mochila/tarjetas', 'alumno'), ['mochila', 'tarjetas', null]);
  assert.deepEqual(at('#/crear/..%2F..%2Fetc', 'maestro'), ['crear', null, null]);
  assert.equal(formatRoute({ page: 'crear', id: '<b>' }), '#/crear');
  assert.equal(formatRoute({ page: 'crear', id: 'clase' }), '#/crear/clase');
});

test('las páginas abiertas existen y el formato rechaza las desconocidas', () => {
  for (const page of OPEN_PAGES) { assert.ok(PAGES.includes(page)); assert.deepEqual(at(`#/${page}`, 'alumno'), [page, null, null]); }
  assert.equal(formatRoute({ page: 'no' }), '#/');
  assert.equal(formatRoute(), '#/');
});
