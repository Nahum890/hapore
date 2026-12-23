import test from 'node:test';
import assert from 'node:assert/strict';
import { DISTANCIA, MARCAS, VELOCIDAD, aKilometrosPorHora, numero, posicionEn, tiempoDeViaje, velocidadValida } from '../src/entry/viaje.js';

const casiIgual = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test('el viaje dura la distancia dividida la velocidad', () => {
  assert.equal(DISTANCIA, 75);
  assert.equal(tiempoDeViaje(5), 15);
  assert.equal(tiempoDeViaje(15), 5);
  assert.equal(tiempoDeViaje(25), 3);
});

test('a velocidad constante avanza lo mismo cada segundo y frena en la parada', () => {
  for (const velocidad of [5, 10, 17, 25]) {
    const duracion = tiempoDeViaje(velocidad);
    casiIgual(posicionEn(velocidad, 0), 0);
    casiIgual(posicionEn(velocidad, 1), velocidad);
    casiIgual(posicionEn(velocidad, 2) - posicionEn(velocidad, 1), velocidad);
    casiIgual(posicionEn(velocidad, duracion), DISTANCIA);
    casiIgual(posicionEn(velocidad, duracion + 5), DISTANCIA);
  }
  assert.equal(posicionEn(10, -1), 0);
});

test('en todo el control, más velocidad es menos tiempo', () => {
  let anterior = Infinity;
  for (let velocidad = VELOCIDAD.min; velocidad <= VELOCIDAD.max; velocidad += 1) {
    const duracion = tiempoDeViaje(velocidad);
    assert.ok(duracion < anterior);
    casiIgual(velocidad * duracion, DISTANCIA);
    anterior = duracion;
  }
});

test('el control solo da velocidades enteras de 5 a 25', () => {
  assert.equal(velocidadValida(4), 5);
  assert.equal(velocidadValida(99), 25);
  assert.equal(velocidadValida('12'), 12);
  assert.equal(velocidadValida(12.6), 13);
  assert.equal(velocidadValida('x'), VELOCIDAD.inicial);
});

test('los números van con coma y se sabe si se redondearon', () => {
  assert.deepEqual(numero(5), { texto: '5', exacto: true });
  assert.deepEqual(numero(7.5), { texto: '7,5', exacto: true });
  assert.deepEqual(numero(tiempoDeViaje(7)), { texto: '10,7', exacto: false });
  assert.deepEqual(numero(aKilometrosPorHora(7)), { texto: '25,2', exacto: true });
});

test('las marcas van cada 25 m hasta la parada', () => {
  assert.deepEqual([...MARCAS], [0, 25, 50, 75]);
  assert.equal(MARCAS.at(-1), DISTANCIA);
});
