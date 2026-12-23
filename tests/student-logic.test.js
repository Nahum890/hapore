// Lógica de las pantallas de estudiante (src/student/*.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES } from '../src/curriculum/challenges.js';
import { fmt, generateExercise } from '../src/curriculum/practice.js';
import { ROUTE_IDS } from '../src/curriculum/route.js';
import { topicById } from '../src/curriculum/topics/recorrido.js';
import { buscar, tiposDe } from '../src/student/busqueda.js';
import { mezclar, resumen } from '../src/student/comprueba.js';
import { armarEjercicios, masDificil } from '../src/student/ejercicios.js';
import { estadoGuardado } from '../src/student/guardado.js';
import { formulaEnPalabras, leerTodo } from '../src/student/lectura.js';
import { siguientePaso } from '../src/student/momentos.js';
import { ayudaPara, revisarRespuesta, separarRespuesta, unidadDe } from '../src/student/respuesta.js';
import { alCambiar, direccionReto, esSiONo, evaluarReto, sinExclamacion } from '../src/student/reto.js';
import { caida, caidaReading } from '../src/sims/physics/freefall.js';
import { gato, gatoReading } from '../src/sims/physics/hydraulic.js';
import { loma, lomaReading } from '../src/sims/physics/energy.js';
import { subibaja, subibajaReading } from '../src/sims/physics/lever.js';
import { mru, mruReading, mruv, mruvReading } from '../src/sims/physics/motion.js';
import { palo, paloReading } from '../src/sims/physics/parallel.js';
import { bomba, bombaReading } from '../src/sims/physics/power.js';
import { tiro, tiroReading } from '../src/sims/physics/projectile.js';

test('después de cada momento propone el que falta; después de Comprobá, el contenido que sigue', () => {
  assert.equal(siguientePaso('explora', {}), 'entende');
  assert.equal(siguientePaso('practica', { entende: true, comproba: true }), 'explora');
  assert.equal(siguientePaso('comproba', {}), null);
  assert.equal(siguientePaso('explora', { entende: true, practica: true, comproba: true }), null);
});

test('el reto distingue logrado, cerca y lejos, también con objetivos negativos', () => {
  const reto = { metric: 'trabajo', target: -200, tolerance: 5 };
  assert.equal(evaluarReto(reto, { trabajo: -198 }).estado, 'logrado');
  assert.equal(evaluarReto(reto, { trabajo: -180 }).estado, 'cerca');
  assert.equal(evaluarReto(reto, { trabajo: 433 }).estado, 'lejos');
  assert.equal(evaluarReto(reto, { velocidad: 3 }), null);
  assert.equal(direccionReto({ valor: -300, objetivo: -200 }), 'pasado');
  assert.equal(direccionReto({ valor: -100, objetivo: -200 }), 'falta');
  assert.equal(direccionReto({ valor: 433, objetivo: -200 }), 'otro');
  assert.equal(sinExclamacion('¡Casi! Ajustá un poquito.'), 'Ajustá un poquito.');
  assert.equal(sinExclamacion('¡Iporã! 15 m/s.'), '15 m/s.');
  assert.equal(esSiONo({ metric: 'gol' }), true);
  assert.equal(esSiONo(CHALLENGES.mru), false);
});

test('cada contenido arma tres ejercicios y acepta su propia respuesta, con coma o con punto', () => {
  for (const id of ROUTE_IDS) {
    for (const ronda of [0, 1]) {
      const ejercicios = armarEjercicios(topicById(id).practice, 1234, ronda);
      assert.equal(ejercicios.length, 3, `${id} ronda ${ronda}`);
      for (const ejercicio of ejercicios) {
        const mostrada = fmt(ejercicio.answer, ejercicio.decimals ?? 2);
        assert.equal(revisarRespuesta(ejercicio, String(ejercicio.answer)).estado, 'bien', `${ejercicio.id}: ${ejercicio.answer}`);
        assert.equal(revisarRespuesta(ejercicio, mostrada).estado, 'bien', `${ejercicio.id}: ${mostrada}`);
      }
    }
  }
});

test('«casi» solo cuando estuvo cerca: signo, unidad o número próximo', () => {
  const ejercicio = { answer: 105, unit: 'm', decimals: 0, data: [{ value: '21' }, { value: '5' }], formula: 'd = v · t' };
  assert.equal(revisarRespuesta(ejercicio, '105 m').estado, 'bien');
  assert.deepEqual([revisarRespuesta(ejercicio, '-105').estado, revisarRespuesta(ejercicio, '-105').motivo], ['casi', 'signo']);
  assert.equal(revisarRespuesta(ejercicio, '105 s').motivo, 'otraUnidad');
  assert.equal(revisarRespuesta(ejercicio, '112').estado, 'casi');
  assert.equal(revisarRespuesta(ejercicio, '4,2').estado, 'todavia');
  assert.equal(revisarRespuesta(ejercicio, 'no sé').estado, 'invalida');
  assert.equal(revisarRespuesta({ answer: 1000, unit: 'J' }, '1.000').estado, 'bien');
  assert.deepEqual(separarRespuesta(' 12,5  m/s '), { numero: '12,5', unidad: 'm/s' });
});

test('Comprobá mezcla las opciones sin perder ninguna y resume sin nota', () => {
  const orden = mezclar(4, 7);
  assert.deepEqual([...orden].sort(), [0, 1, 2, 3]);
  assert.deepEqual(mezclar(4, 7), orden);
  assert.deepEqual(resumen([{ a: 0 }, { a: 1 }, { a: 2 }], { 0: 0, 1: 2 }), { claro: [0], repasar: [1, 2] });
});

test('el buscador ignora acentos y mayúsculas y entiende palabras de todos los días', () => {
  assert.equal(buscar('colectivo')[0], 'mru');
  assert.equal(buscar('PENAL')[0], 'parabolico-progresivo');
  assert.equal(buscar('caida libre')[0], 'caida-libre');
  assert.equal(buscar('el gato')[0], 'pascal');
  assert.deepEqual(buscar('zzz'), []);
  assert.deepEqual(buscar('   '), []);
  assert.ok(tiposDe('mru', { conCaso: true }).includes('caso'));
  assert.ok(tiposDe('mru').includes('simulador'));
});

test('las fórmulas se leen con palabras', () => {
  assert.equal(formulaEnPalabras('v = d / t'), 'v es igual a d dividido t');
  assert.equal(leerTodo(['Primero.', '', 'Después;']), 'Primero. Después');
});

test('«Sin internet» dice solo lo que de verdad quedó guardado', () => {
  assert.equal(estadoGuardado({ nativa: true }), 'nativa');
  assert.equal(estadoGuardado({ activo: true, archivos: 40, registrado: true }), 'guardada');
  assert.equal(estadoGuardado({ registrado: true, activo: false }), 'guardando');
  assert.equal(estadoGuardado({ registrado: false }), 'todavia');
  assert.equal(estadoGuardado({ error: true }), 'noSe');
});

test('un reto se cumple solo con los datos del enunciado', () => {
  const casos = {
    mru: [mruReading(mru({ velocidad: 15, distancia: 75 })), mruReading(mru({ velocidad: 10, distancia: 50 }))],
    mruv: [mruvReading(mruv({ velocidadInicial: 20, aceleracion: 5 })), mruvReading(mruv({ velocidadInicial: 16, aceleracion: 3.2 }))],
    'caida-libre': [caidaReading(caida({ altura: 20 })), caidaReading(caida({ altura: 3.2, g: 1.62 }))],
    'movimiento-parabolico': [tiroReading(tiro({ velocidad: 20, angulo: 45 })), tiroReading(tiro({ velocidad: 25, angulo: 19.9 }))],
    'fuerzas-paralelas': [paloReading(palo({ masa: 20, largo: 2, posicion: 1.5 })), paloReading(palo({ masa: 10, largo: 2, posicion: 1 }))],
    momento: [subibajaReading(subibaja({ m1: 30, d1: 1.5, m2: 45, d2: 1 })), subibajaReading(subibaja({ m1: 30, d1: 1, m2: 30, d2: 1 }))],
    potencia: [bombaReading(bomba({ litros: 1000, altura: 10, tiempo: 100 })), bombaReading(bomba({ litros: 500, altura: 10, tiempo: 50 }))],
    energia: [lomaReading(loma({ altura: 2.5, masa: 60, fraccion: 0 })), lomaReading(loma({ altura: 5, masa: 60, fraccion: 0.5 }))],
    pascal: [gatoReading(gato({ masa: 500, areaChica: 4, areaGrande: 100, altura: 0.1 })), gatoReading(gato({ masa: 100, areaChica: 20, areaGrande: 100, altura: 0.1 }))],
  };
  const conDatos = Object.entries(CHALLENGES).filter(([, reto]) => reto.given).map(([id]) => id);
  assert.deepEqual(Object.keys(casos).sort(), conDatos.sort());
  for (const [id, [bien, otros]] of Object.entries(casos)) {
    assert.equal(evaluarReto(CHALLENGES[id], bien)?.estado, 'logrado', id);
    assert.equal(evaluarReto(CHALLENGES[id], otros)?.estado, 'datos', `${id}: con otros datos`);
    assert.ok(CHALLENGES[id].data.es && CHALLENGES[id].data.gn, id);
  }
  // En el subibaja vale también sentarlos al revés.
  assert.equal(evaluarReto(CHALLENGES.momento, subibajaReading(subibaja({ m1: 45, d1: 1, m2: 30, d2: 1.5 }))).estado, 'logrado');
});

test('al cambiar un control se va la felicitación, no la pista', () => {
  const logrado = mruReading(mru({ velocidad: 15, distancia: 75 }));
  const lejos = mruReading(mru({ velocidad: 10, distancia: 75 }));
  assert.equal(alCambiar(CHALLENGES.mru, logrado), null);
  assert.equal(alCambiar(CHALLENGES.mru, lejos), lejos);
  assert.equal(alCambiar(CHALLENGES.mru, null), null);
});

test('dividir en vez de multiplicar no se confunde con un error de unidades', () => {
  const ejercicio = { answer: 130, unit: 'm', decimals: 0, formula: 'd = v · t', data: [{ sym: 'v', value: '13', unit: 'm/s' }, { sym: 't', value: '10', unit: 's' }] };
  const revision = revisarRespuesta(ejercicio, '1,3');
  assert.deepEqual([revision.estado, revision.motivo, revision.unitSlip], ['todavia', 'dividio', false]);
  assert.equal(revisarRespuesta(ejercicio, '13000').motivo, 'unidades');
  assert.equal(revisarRespuesta(ejercicio, '1300').motivo, 'coma');
});

test('cada intento recibe una ayuda distinta, de la pista a los datos puestos', () => {
  const dichas = [];
  for (const motivo of ['dividio', 'dividio', 'formula', 'formula']) dichas.push(ayudaPara(motivo, dichas));
  assert.deepEqual(dichas, ['dividio', 'pista', 'guiaFormula', 'guiaDatos']);
  assert.equal(ayudaPara('formula', dichas), 'guiaDatos');
  assert.equal(ayudaPara('formula', ['pista']), 'guiaFormula', 'si ya vio la pista, no se repite');
});

test('toda unidad que piden los ejercicios se reconoce; kg no pasa por cm²', () => {
  for (const id of ROUTE_IDS) for (const generador of topicById(id).practice) {
    const { unit } = generateExercise(generador, 3);
    if (unit) assert.ok(unidadDe(unit), `${generador}: ${unit}`);
  }
  const area = generateExercise('pascal-area', 7);
  assert.equal(revisarRespuesta(area, `${area.answer} cm2`).estado, 'bien');
  assert.equal(revisarRespuesta(area, `${area.answer} kg`).motivo, 'otraUnidad');
  assert.equal(revisarRespuesta({ answer: 0.0015, unit: 'm', decimals: 4 }, '1,5e−3').estado, 'bien');
});

test('se avisa antes del ejercicio que pide bastante más, y solo si lo hay', () => {
  const de = ids => ids.map(id => generateExercise(id, 7));
  assert.equal(masDificil(de(['ruta-mru-distance', 'ruta-mru-time', 'ruta-mru-meet'])), 2);
  assert.equal(masDificil(de(['ruta-mru-distance', 'ruta-mru-time'])), -1);
});
