// La docente escribe el enunciado a mano y carga los números aparte. Si no coinciden, al
// estudiante que contesta bien se le diría que está mal: el motor compara antes de guardar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { revisarEnunciado } from '../src/teacher/revisarEnunciado.js';
import { computeAnswer, CONCEPT_OPTIONS } from '../src/utils/customExercises.js';
import { validateExercise } from '../src/physics/physicsValidator.js';

const revisar = (question, conceptValue, values) => revisarEnunciado({
  question, conceptValue, values: { gravity: 9.8, ...values },
  respuesta: computeAnswer(conceptValue, { gravity: 9.8, ...values }), unidad: CONCEPT_OPTIONS.find(c => c.value === conceptValue).unit,
});

test('avisa cuando el enunciado y la respuesta para corregir no dicen lo mismo', async () => {
  const otraCosa = await revisar('Una pelota sale a 20 m/s con 45 grados. ¿Hasta dónde llega?', 'componente-horizontal', { v0: 20, angle: 30 });
  assert.equal(otraCosa.clave, 'custom.ojo.resultado');
  assert.deepEqual(otraCosa.datos, { suyo: '40,82 m', guardada: '17,32 m/s' });
  const otroAngulo = await revisar('Una pelota sale a 20 m/s con 45 grados. ¿Qué distancia horizontal alcanza?', 'alcance', { v0: 20, angle: 30 });
  assert.equal(otroAngulo.clave, 'custom.ojo.resultado');
  const otraGravedad = await revisar('Una pelota sale a 20 m/s con 30°. ¿Cuál es el alcance?', 'alcance', { v0: 20, angle: 30, gravity: 10 });
  assert.equal(otraGravedad.clave, 'custom.ojo.resultado', 'con 10 en vez de 9,8 la cuenta del estudiante no entra en el margen');
  const sinAngulo = await revisar('Un dron suelta un paquete a 20 m/s. ¿Cuál es la velocidad horizontal?', 'componente-horizontal', { v0: 20, angle: 30 });
  assert.equal(sinAngulo.clave, 'custom.ojo.dato');
  assert.equal(sinAngulo.datos.dato, '30°');
});

test('no molesta cuando coinciden, aunque estén escritos de otra forma', async () => {
  for (const [texto, concepto, valores] of [
    ['Una pelota sale a 20 m/s con un ángulo de 30°. ¿Cuál es el alcance?', 'alcance', { v0: 20, angle: 30 }],
    ['Una pelota sale a 72 km/h con 30 grados. ¿Qué altura máxima alcanza?', 'altura-maxima', { v0: 20, angle: 30 }],
    ['Se patea una pelota a 20 m/s con 30°, con g = 10 m/s². ¿Cuánto tiempo está en el aire?', 'tiempo-de-vuelo', { v0: 20, angle: 30, gravity: 10 }],
    ['Se patea una pelota a 20 m/s. ¿Con qué ángulo debe salir para caer a 30 m?', 'angulo', { v0: 20, targetDistance: 30 }],
    ['Pelota ojejapi 20 m/s-pe, 30° reheve. ¿Mba’e alcance oguereko?', 'alcance', { v0: 20, angle: 30 }],
  ]) assert.equal(await revisar(texto, concepto, valores), null, texto);
});

test('una distancia a la que no se llega no tiene ángulo que inventar', () => {
  assert.equal(computeAnswer('angulo', { v0: 10, gravity: 9.8, targetDistance: 30 }), null);
  assert.ok(Math.abs(computeAnswer('angulo', { v0: 20, gravity: 10, targetDistance: 40 }) - 45) < 0.01);
});

test('los dos ángulos que llegan a la misma distancia son respuestas correctas', () => {
  const ejercicio = { question: '¿Con qué ángulo debe salir para caer a 30 m?', unit: '°', correctAnswer: 23.65, values: { v0: 20, gravity: 9.8, targetDistance: 30 } };
  assert.equal(validateExercise(ejercicio, '23,65').correct, true);
  assert.equal(validateExercise(ejercicio, '66,35').correct, true);
  assert.equal(validateExercise(ejercicio, '45').correct, false);
  assert.equal(validateExercise({ ...ejercicio, question: '¿Cuál es el menor ángulo para caer a 30 m?' }, '66,35').correct, false);
  assert.equal(validateExercise({ ...ejercicio, unit: 'm', values: { v0: 20, angle: 30 } }, '66,35').correct, false);
});
