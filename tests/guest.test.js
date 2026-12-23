import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { endGuest, getGuest, moveGuestProgress, startGuest } from '../src/auth/guest.js';
import { crearMemoria, olvidarTodo } from '../src/utils/memoria.js';

class MemoryStorage {
  #map = new Map();
  get length() { return this.#map.size; }
  key(index) { return [...this.#map.keys()][index] ?? null; }
  getItem(key) { return this.#map.has(key) ? this.#map.get(key) : null; }
  setItem(key, value) { this.#map.set(key, String(value)); }
  removeItem(key) { this.#map.delete(key); }
}

beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

test('probar sin cuenta no crea cuentas ni sesiones', () => {
  const guest = startGuest('alumno');
  assert.equal(guest.guest, true);
  assert.equal(guest.role, 'alumno');
  assert.deepEqual(getGuest(), guest);
  assert.equal(localStorage.getItem('guarania:accounts:v1'), null);
  assert.equal(localStorage.getItem('guarania:session:v1'), null);
});

test('un rol inventado entra como estudiante y un dato roto no rompe la app', () => {
  assert.equal(startGuest('admin').role, 'alumno');
  localStorage.setItem('pyfis:guest', '{roto');
  assert.equal(getGuest(), null);
  localStorage.setItem('pyfis:guest', '{"role":"admin"}');
  assert.equal(getGuest(), null);
});

test('estudiante y docente de prueba no comparten avance', () => {
  assert.notEqual(startGuest('alumno').id, startGuest('maestro').id);
});

test('borrar la prueba elimina lo del invitado y deja intactas las cuentas', () => {
  startGuest('alumno');
  localStorage.setItem('guarania:profile:invitado:pyfis:steps', '{"mru":{}}');
  localStorage.setItem('guarania:profile:invitado-docente:pyfis:steps', '{}');
  localStorage.setItem('guarania:profile:cuenta-1:pyfis:steps', '{"mruv":{}}');
  endGuest({ erase: true });
  assert.equal(getGuest(), null);
  assert.equal(localStorage.getItem('guarania:profile:invitado:pyfis:steps'), null);
  assert.equal(localStorage.getItem('guarania:profile:invitado-docente:pyfis:steps'), null);
  assert.equal(localStorage.getItem('guarania:profile:cuenta-1:pyfis:steps'), '{"mruv":{}}');
});

test('entrar con una cuenta deja guardada la prueba, sin mezclarla', () => {
  startGuest('alumno');
  localStorage.setItem('guarania:profile:invitado:guarania:xp', '30');
  endGuest();
  assert.equal(getGuest(), null);
  assert.equal(localStorage.getItem('guarania:profile:invitado:guarania:xp'), '30');
});

test('al crear la cuenta se lleva el avance sin pisar lo que ya tenía ni copiar datos sensibles', () => {
  startGuest('alumno');
  localStorage.setItem('guarania:profile:invitado:pyfis:steps', '{"mru":{"explora":"x"}}');
  localStorage.setItem('guarania:profile:invitado:guarania:xp', '30');
  localStorage.setItem('guarania:profile:invitado:guarania:cloudSession', 'secreto');
  localStorage.setItem('guarania:profile:nueva:guarania:xp', '80');
  moveGuestProgress('nueva', 'alumno');
  assert.equal(localStorage.getItem('guarania:profile:nueva:pyfis:steps'), '{"mru":{"explora":"x"}}');
  assert.equal(localStorage.getItem('guarania:profile:nueva:guarania:xp'), '80');
  assert.equal(localStorage.getItem('guarania:profile:nueva:guarania:cloudSession'), null);
  assert.equal(getGuest(), null);
  assert.equal(localStorage.getItem('guarania:profile:invitado:pyfis:steps'), null);
});

test('un docente de prueba se lleva sus clases, tarjetas y actividades dadas, y no borra lo de otra persona', () => {
  startGuest('maestro');
  const suyo = ['guarania:lessons', 'guarania:customFlashcards', 'guarania:exerciseFlags', 'guarania:teacherActivities', 'pyfis:teacherTopics', 'pyfis:teacherGiven'];
  suyo.forEach(key => localStorage.setItem(`guarania:profile:invitado-docente:${key}`, `["${key}"]`));
  localStorage.setItem('guarania:profile:invitado:pyfis:steps', '{"mru":{}}');
  moveGuestProgress('profe', 'maestro');
  suyo.forEach(key => assert.equal(localStorage.getItem(`guarania:profile:profe:${key}`), `["${key}"]`, key));
  assert.equal(localStorage.getItem('guarania:profile:invitado-docente:guarania:lessons'), null);
  assert.equal(localStorage.getItem('guarania:profile:invitado:pyfis:steps'), '{"mru":{}}', 'la prueba de estudiante sigue ahí');
  assert.equal(getGuest(), null);
});

test('si no hay lugar para copiar, lo del invitado no se borra', () => {
  startGuest('maestro');
  localStorage.setItem('guarania:profile:invitado-docente:guarania:lessons', '["clase"]');
  const guardar = localStorage.setItem.bind(localStorage);
  localStorage.setItem = (key, value) => { if (key.startsWith('guarania:profile:profe:')) throw new Error('QuotaExceededError'); guardar(key, value); };
  moveGuestProgress('profe', 'maestro');
  assert.equal(localStorage.getItem('guarania:profile:invitado-docente:guarania:lessons'), '["clase"]');
  assert.equal(getGuest(), null, 'igual entra con su cuenta');
});

test('al cambiar de persona se olvida lo que las pantallas tenían en memoria', async () => {
  const respuestas = crearMemoria();
  const { leerPedido, pedir } = await import('../src/teacher/pedido.js');
  respuestas.set('invitado:mru', { texto: '12' });
  pedir('clase', 'c1');
  olvidarTodo();
  assert.equal(respuestas.size, 0);
  assert.equal(leerPedido('clase'), null);
});
