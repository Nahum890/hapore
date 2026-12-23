// «¿En cuánto tiempo lo alcanza?» Si el de atrás va más lento, no lo alcanza nunca:
// restar las velocidades al revés da un número que parece bueno y es mentira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leer, resolverLectura } from '../src/ai/motor/index.js';

// [enunciado, segundos hasta alcanzarlo o null si no lo alcanza]
const CASOS = [
  ['El perro del vecino corre a 3 m/s detrás de una gallina que ya le lleva 12 m de ventaja y que huye en línea recta a 4 m/s. ¿En cuánto tiempo la alcanza?', null],
  ['El perro del vecino corre a 5 m/s detrás de una gallina que ya le lleva 12 m de ventaja y que huye en línea recta a 4 m/s. ¿En cuánto tiempo la alcanza?', 12],
  ['Un ladrón corre a 8 m/s y un policía está 40 m detrás, corriendo a 7 m/s. ¿En cuánto tiempo lo alcanza?', null],
  ['Un ladrón corre a 5 m/s y un policía está 40 m detrás, corriendo a 7 m/s. ¿En cuánto tiempo lo alcanza?', 20],
  ['Un patrullero persigue a un auto que le lleva 500 m de ventaja. El auto va a 35 m/s y el patrullero a 30 m/s. ¿En cuánto tiempo lo alcanza?', null],
  ['Un patrullero persigue a un auto que le lleva 500 m de ventaja. El auto va a 25 m/s y el patrullero a 30 m/s. ¿En cuánto tiempo lo alcanza?', 100],
  ['Un auto parte a 100 km/h y 30 minutos después otro parte del mismo lugar a 80 km/h en la misma dirección. ¿Cuánto tarda el segundo en alcanzar al primero?', null],
  ['Un camión sale a 60 km/h. Una hora después sale un auto a 90 km/h por la misma ruta. ¿En cuánto tiempo lo alcanza?', 7200],
  ['Un auto sale a 90 km/h una hora después de un camión que va a 60 km/h en el mismo sentido. ¿En cuánto tiempo lo alcanza?', 7200],
  ['Un auto sale a 50 km/h una hora después de un camión que va a 60 km/h en el mismo sentido. ¿En cuánto tiempo lo alcanza?', null],
  ['Un galgo corre a 15 m/s y persigue a una liebre que corre a 18 m/s y le lleva 30 m. ¿En cuánto tiempo la alcanza?', null],
  ['Una liebre corre a 10 m/s. La persigue un galgo a 15 m/s que está 50 m atrás. ¿En cuánto tiempo la alcanza?', 10],
  ['Dos ciclistas van en el mismo sentido. El de adelante va a 6 m/s y el de atrás a 8 m/s. Los separan 40 m. ¿En cuánto tiempo lo alcanza?', 20],
  ['Dos ciclistas van en el mismo sentido. El de adelante va a 8 m/s y el de atrás a 6 m/s. Los separan 40 m. ¿En cuánto tiempo lo alcanza?', null],
  ['Ana camina a 1 m/s y Luis la sigue a 2 m/s. Ana le lleva 30 m de ventaja. ¿En cuánto tiempo la alcanza?', 30],
  ['Ana camina a 2 m/s y Luis la sigue a 1 m/s. Ana le lleva 30 m de ventaja. ¿En cuánto tiempo la alcanza?', null],
  ['Una moto a 20 m/s va 100 m adelante de un auto que va a 25 m/s en el mismo sentido. ¿En cuánto tiempo el auto alcanza a la moto?', 20],
  ['Una moto a 30 m/s va 100 m adelante de un auto que va a 25 m/s en el mismo sentido. ¿En cuánto tiempo el auto alcanza a la moto?', null],
];

for (const [texto, tiempo] of CASOS) {
  test(`${tiempo ? `lo alcanza a los ${tiempo} s` : 'no lo alcanza nunca'}: ${texto}`, () => {
    const r = resolverLectura(leer(texto));
    if (tiempo === null) return assert.equal(r.estado, 'imposible');
    assert.equal(r.estado, 'resuelto');
    assert.ok(r.c.resultados.some(x => Math.abs(x.valor - tiempo) < 1e-6), String(r.c.resultados.map(x => x.valor)));
  });
}
