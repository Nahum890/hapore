// Pantallas del docente: qué toca hoy, registro de lo dado, cómo va el grupo,
// dónde dar una mano y los planes de los 13 contenidos (con sus números).
import test from 'node:test';
import assert from 'node:assert/strict';
import { progressSnapshot } from '../src/cloud/classCloud.js';
import { ROUTE_IDS, contentById } from '../src/curriculum/route.js';
import { topicById } from '../src/curriculum/topics/recorrido.js';
import { TEACHER_MESSAGES } from '../src/i18n/teacherMessages.js';
import { GRUPO_DE_EJEMPLO } from '../src/teacher/grupo/ejemplo.js';
import {
  FORMAS, actividadesDadas, avanceDelGrupo, avisoParaCasa, banderasDelGrupo, copiaSinContacto, dadaEn, deshacer, dondeAyudar, enlaceDeContenido, estadoDeParada,
  estudianteDe, limpiarRegistro, marcarDada, porNombre, porqueSugerido, practicaDeRegistro, practicaPorContenido, sugerido, ultimaDada,
} from '../src/teacher/logica.js';
import { PLANES } from '../src/teacher/planes.js';
import { parseRoute } from '../src/utils/appRoute.js';

const marca = (contentId, at, way = 'proyector') => ({ key: `k-${contentId}-${at}`, contentId, way, at });

test('sin nada marcado se sugiere el primero; después, el que sigue al último dado', () => {
  assert.equal(sugerido([]), 'mru');
  assert.equal(sugerido([marca('mru', '2026-08-01T10:00:00Z')]), 'mruv');
  // Cuenta lo último que se dio, aunque sea de más atrás en el recorrido.
  assert.equal(sugerido([marca('newton', '2026-08-01'), marca('caida-libre', '2026-08-02')]), 'movimiento-parabolico');
  // El último del recorrido: vuelve a lo primero que falte.
  assert.equal(sugerido([marca('pascal', '2026-09-01')]), 'mru');
  const todo = ROUTE_IDS.map((id, index) => marca(id, `2026-08-${String(index + 1).padStart(2, '0')}`));
  assert.equal(sugerido(todo), 'pascal');
});

test('el registro ignora basura, guarda la forma y se puede deshacer', () => {
  const sucio = [null, { key: 'x' }, { key: 'a', contentId: 'mru', way: 'radio' }, { key: 'b', contentId: 'hidrostatica', way: 'papel', at: '1' }];
  assert.deepEqual(limpiarRegistro(sucio), [{ key: 'b', contentId: 'pascal', way: 'papel', at: '1' }]);
  assert.deepEqual(limpiarRegistro('roto'), []);
  let registro = marcarDada([], { contentId: 'mru', way: 'casa', at: '2026-08-01', key: 'uno' });
  registro = marcarDada(registro, { contentId: 'mru', way: 'papel', at: '2026-08-03', key: 'dos' });
  assert.equal(ultimaDada(registro).key, 'dos');
  assert.equal(dadaEn(registro, 'mru').way, 'papel');
  assert.equal(dadaEn(registro, 'mruv'), null);
  assert.deepEqual(deshacer(registro, 'dos').map(item => item.key), ['uno']);
  // Para el piloto: el mismo contenido dos veces en un día es una actividad.
  const dia = marcarDada(marcarDada([], { contentId: 'mru', way: 'proyector', at: '2026-08-03T08:00:00' }), { contentId: 'mru', way: 'casa', at: '2026-08-03T11:00:00' });
  assert.equal(actividadesDadas(dia), 1);
  assert.equal(actividadesDadas(registro), 2);
});

const miembro = (id, datos = {}) => ({ student_id: id, display_name: id, attempts: 0, correct: 0, cards_consolidated: 0, solved: 0, xp: 0, topic_stats: {}, error_summary: {}, last_sync: null, ...datos });

test('distingue «sin datos sincronizados» de «sin actividad todavía»', () => {
  assert.equal(estudianteDe(miembro('a')).estado, 'sin-datos');
  assert.equal(estudianteDe(miembro('b', { last_sync: '2026-08-01' })).estado, 'sin-actividad');
  assert.equal(estudianteDe(miembro('c', { last_sync: '2026-08-01', attempts: 2 })).estado, 'activo');
  assert.equal(estudianteDe({ id: 'd', name: 'Local', local: true }).estado, 'sin-actividad');
});

test('la práctica se junta por contenido (tiro parabólico incluido)', () => {
  assert.deepEqual(practicaPorContenido({ componentes: { attempts: 2, correct: 1 }, alcance: { attempts: 1, correct: 1 }, mru: { attempts: 4, correct: 9 }, hidrostatica: { attempts: 1, correct: 0 }, inventado: { attempts: 3 } }), {
    'movimiento-parabolico': { intentos: 3, aciertos: 2 },
    mru: { intentos: 4, aciertos: 4 },
    pascal: { intentos: 1, aciertos: 0 },
  });
});

test('sin nube, el registro del aparato cuenta por contenido', () => {
  const exercises = [{ id: 'dron-1', scenario: 'dron', expectedConcept: 'alcance' }];
  const registro = [
    { exerciseId: 'mru:x', expectedConcept: 'mru', correct: true },
    { exerciseId: 'mru:y', expectedConcept: 'mru', correct: false },
    { exerciseId: 'dron-1', correct: true },
  ];
  const practica = practicaPorContenido(practicaDeRegistro(registro, exercises));
  assert.deepEqual(practica.mru, { intentos: 2, aciertos: 1 });
  assert.equal(practica['movimiento-parabolico'].intentos, 1);
});

test('la lista va por código o nombre, sin ordenar por resultados', () => {
  const lista = porNombre(['03-A-10', 'Belén', '03-A-2', 'ana'].map(nombre => ({ nombre })));
  assert.deepEqual(lista.map(item => item.nombre), ['03-A-2', '03-A-10', 'ana', 'Belén']);
});

test('el avance cuenta sobre quienes mandaron datos', () => {
  const estudiantes = [
    miembro('a', { last_sync: 'x', attempts: 3, topic_stats: { mru: { attempts: 3, correct: 3 } } }),
    miembro('b', { last_sync: 'x', attempts: 1, topic_stats: { mru: { attempts: 1, correct: 0 } } }),
    miembro('c', { last_sync: 'x' }),
    miembro('d'),
  ].map(estudianteDe);
  const avance = avanceDelGrupo(estudiantes);
  assert.equal(avance.conDatos, 3);
  assert.equal(avance.porContenido.mru, 2);
  assert.equal(avance.hayPorContenido, true);
  assert.equal(estadoDeParada(0, 3), 'nuevo');
  assert.equal(estadoDeParada(2, 3), 'en-curso');
  assert.equal(estadoDeParada(3, 3), 'hecho');
});

test('dónde dar una mano: nada con menos de 3 activos y nunca con nombres', () => {
  const flojo = { attempts: 3, correct: 0 };
  const dos = [miembro('a', { attempts: 3, topic_stats: { mru: flojo } }), miembro('b', { attempts: 3, topic_stats: { mru: flojo } })];
  assert.equal(dondeAyudar(dos).listo, false);
  const tres = [...dos, miembro('c', { attempts: 3, error_summary: { olvida_gravedad: 2 }, topic_stats: { mru: { attempts: 3, correct: 3 } } }),
    miembro('d', { attempts: 2, error_summary: { olvida_gravedad: 3 } })];
  const resultado = dondeAyudar(tres);
  assert.equal(resultado.listo, true);
  assert.deepEqual(resultado.contenidos, [{ contentId: 'mru', cantidad: 2 }]);
  assert.deepEqual(resultado.errores, [{ key: 'olvida_gravedad', cantidad: 2, contentId: 'movimiento-parabolico' }]);
  assert.doesNotMatch(JSON.stringify(resultado), /"[abcd]"/);
});

test('por banderita: cuántos la practicaron y a cuántos les cuesta', () => {
  const personas = [
    { id: 'a', topic_stats: { componentes: { attempts: 3, correct: 1 }, mru: { attempts: 2, correct: 0 }, 'f-1': { attempts: 1, correct: 0 } } },
    { id: 'b', topic_stats: { componentes: { attempts: 2, correct: 2 } } },
  ].map(estudianteDe);
  const total = banderasDelGrupo(personas);
  assert.deepEqual(total.componentes, { practicaron: 2, cuesta: 1 });
  // Un solo intento no alcanza para decir que le cuesta.
  assert.deepEqual(total['f-1'], { practicaron: 1, cuesta: 0 });
  assert.equal(total.mru, undefined, 'los contenidos del recorrido no son banderitas');
  assert.ok(personas[0].repasar.includes('mru') && personas[0].repasar.includes('componentes'));
  assert.deepEqual(personas[1].repasar, []);
});

test('la copia sin internet no guarda teléfonos ni correos', () => {
  const copia = copiaSinContacto([{ id: '1', code: 'ABC', title: 'A', config: {}, class_members: [{ student_id: 's', phone: '0981', email: 'x@y.z', attempts: 1 }] }]);
  assert.deepEqual(copia[0].class_members, [{ student_id: 's', attempts: 1 }]);
});

test('hay un plan para cada contenido, en los dos idiomas y con 3 pasos por forma', () => {
  assert.deepEqual(Object.keys(PLANES).sort(), [...ROUTE_IDS].sort());
  const prohibido = /incorrect|fallaste|perdiste|mal hecho|ranking|racha|vidas restantes|matem[aá]tica|Kyre.?[yỹ] F[ií]s/i;
  for (const id of ROUTE_IDS) {
    const plan = PLANES[id];
    const textos = [plan.respuesta];
    for (const forma of FORMAS) {
      assert.equal(plan[forma].length, 3, `${id}: ${forma}`);
      textos.push(...plan[forma]);
    }
    for (const texto of textos) {
      for (const idioma of ['es', 'gn']) {
        assert.ok(texto[idioma]?.trim(), `${id}: falta ${idioma}`);
        assert.ok(texto[idioma].length <= 130, `${id}: paso muy largo: ${texto[idioma]}`);
        assert.doesNotMatch(texto[idioma], prohibido);
      }
    }
    const conocidas = topicById(id).formulas.map(item => item.f);
    assert.ok(plan.formulas.length >= 1 && plan.formulas.every(f => conocidas.includes(f)), `${id}: fórmulas que no están en el tema`);
  }
});

test('los números de los planes salen de las cuentas', () => {
  const g = 9.8;
  const rad = grados => grados * Math.PI / 180;
  const cerca = (real, escrito, margen = 0.5) => assert.ok(Math.abs(real - escrito) <= margen, `${real} no es ${escrito}`);
  const texto = id => JSON.stringify(PLANES[id]);
  const dice = (id, numero) => assert.ok(texto(id).includes(numero), `${id} no dice ${numero}`);
  // MRU: 150 m
  cerca(150 / 10, 15, 0); cerca(150 / 15, 10, 0); dice('mru', '150 m'); dice('mru', '10 s');
  // MRUV: 12 m/s frenando 3 m/s²
  cerca(12 / 3, 4, 0); cerca(12 ** 2 / (2 * 3), 24, 0); cerca((24 ** 2 / 6) / (12 ** 2 / 6), 4, 0); dice('mruv', '24 m');
  // Caída: 4,9 m
  cerca(Math.sqrt(2 * 4.9 / g), 1, 0.001); dice('caida-libre', '4,9 m');
  // Calesita: la mitad del tiempo por vuelta, 4 veces la aceleración
  const centripeta = periodo => 4 * Math.PI ** 2 * 2 / periodo ** 2;
  cerca(centripeta(2) / centripeta(4), 4, 0.001); dice('movimiento-circular', '4 veces');
  // Penal: 11 m, 20 m/s
  const altura = (grados, x = 11, v = 20) => x * Math.tan(rad(grados)) - g * x ** 2 / (2 * v ** 2 * Math.cos(rad(grados)) ** 2);
  cerca(11 / (20 * Math.cos(rad(16))), 0.57, 0.005); cerca(altura(16), 1.55, 0.005); cerca(altura(30), 4.4, 0.05); cerca(altura(18), 1.94, 0.005);
  dice('parabolico-progresivo', '1,55 m'); dice('parabolico-progresivo', '1,94 m');
  // Rampa: 40 kg, 10°
  const empuje = mu => 40 * g * (Math.sin(rad(10)) + mu * Math.cos(rad(10)));
  cerca(40 * g, 392, 0); cerca(empuje(0), 68, 0.5); cerca(empuje(0.1), 107, 0.5); assert.ok(70 > empuje(0));
  // Palo de 2 m, 196 N a 0,5 m
  cerca(196 * 1.5 / 2, 147, 0); cerca(196 * 0.5 / 2, 49, 0);
  // Subibaja: 30 kg a 1,5 m y 45 kg a 1 m
  cerca(30 * 1.5, 45 * 1, 0); dice('momento', '1,5 m'); assert.ok(45 * 1.5 > 30 * 1.5, 'a igual distancia baja el lado más pesado');
  // Trabajo
  cerca(300 * 10, 3000, 0); cerca(3000 - 200 * 10, 1000, 0);
  // Bomba: 600 L a 8 m
  const trabajo = 600 * g * 8;
  cerca(trabajo, 47040, 0.001); cerca(trabajo / 240, 196, 0.001); cerca(trabajo / 480, 98, 0.001); cerca(trabajo / 240 / 0.5, 392, 0.001);
  // Loma de 5 m
  cerca(Math.sqrt(2 * g * 5), 9.9, 0.05);
  // Gato: 4900 N, área 25 veces
  cerca(4900 / 25, 196, 0); cerca(2 * 25, 50, 0); cerca(196 * 0.5, 4900 * 0.02, 0.001);
});

test('la práctica de los 13 contenidos le llega al docente por la nube', () => {
  // Igual que lo manda Practica.jsx: con el id del tema.
  const attemptLog = ROUTE_IDS.map(id => topicById(id).id).flatMap(id => [
    { exerciseId: `${id}:a`, expectedConcept: id, correct: true },
    { exerciseId: `${id}:b`, expectedConcept: id, correct: false },
  ]);
  const enviado = JSON.parse(JSON.stringify(progressSnapshot({ attempts: attemptLog.length, attemptLog })));
  assert.deepEqual(Object.keys(practicaPorContenido(enviado.topic_stats)).sort(), [...ROUTE_IDS].sort());
  assert.deepEqual(practicaPorContenido(enviado.topic_stats).mru, { intentos: 2, aciertos: 1 });
  // La base acepta hasta 4000 bytes por estudiante.
  assert.ok(JSON.stringify(enviado.topic_stats).length < 2000);
});

test('dice por qué sugiere ese contenido', () => {
  assert.deepEqual(porqueSugerido([]), { motivo: 'primero', anterior: null });
  assert.deepEqual(porqueSugerido([marca('mru', '2026-08-01')]), { motivo: 'sigue', anterior: 'mru' });
  assert.equal(porqueSugerido([marca('pascal', '2026-09-01')]).motivo, 'falta');
  const todo = ROUTE_IDS.map((id, index) => marca(id, `2026-08-${String(index + 1).padStart(2, '0')}`));
  assert.equal(porqueSugerido(todo).motivo, 'todos');
});

test('el grupo de ejemplo tiene la forma de un grupo, sin contactos, y muestra dónde dar una mano', () => {
  assert.equal(GRUPO_DE_EJEMPLO.length, 12);
  assert.equal(new Set(GRUPO_DE_EJEMPLO.map(item => item.student_id)).size, 12);
  for (const item of GRUPO_DE_EJEMPLO) {
    assert.match(item.display_name, /^Ejemplo \d{2}$/);
    assert.ok(!('phone' in item) && !('email' in item), item.display_name);
    assert.ok(item.attempts >= item.correct && item.correct >= item.solved, item.display_name);
    assert.equal(estudianteDe(item).estado, 'activo');
  }
  const ayuda = dondeAyudar(GRUPO_DE_EJEMPLO);
  assert.equal(ayuda.listo, true);
  assert.deepEqual(ayuda.errores.map(item => item.key), ['confunde_componentes']);
  assert.deepEqual(ayuda.contenidos.map(item => item.contentId), ['mruv', 'caida-libre']);
});

test('el aviso para casa se entiende solo: pregunta, qué hacer y enlace', () => {
  const t = (clave, datos = {}) => TEACHER_MESSAGES.es[clave].replace(/\{(\w+)\}/g, (_, nombre) => datos[nombre]);
  const enLaCompu = { protocol: 'http:', hostname: 'localhost', origin: 'http://localhost:5201' };
  for (const id of ROUTE_IDS) {
    const texto = avisoParaCasa(id, { t, language: 'es', ubicacion: enLaCompu });
    assert.ok(texto.includes(contentById(id).question.es), id);
    assert.match(PLANES[id].casa[1].es, /^En casa:/, id);
    assert.ok(texto.includes(PLANES[id].casa[1].es), id);
    assert.ok(texto.endsWith(`https://pyfisia.vercel.app/demo#/camino/${id}`), id);
  }
  // Publicada con https usa su propia dirección; el APK (https://localhost), la pública.
  assert.equal(enlaceDeContenido('mru', { protocol: 'https:', hostname: 'otra.test', origin: 'https://otra.test' }), 'https://otra.test/demo#/camino/mru');
  assert.equal(enlaceDeContenido('mru', { protocol: 'https:', hostname: 'localhost', origin: 'https://localhost' }), 'https://pyfisia.vercel.app/demo#/camino/mru');
  // Quien lo recibe sin cuenta cae en el contenido, no en la portada.
  assert.deepEqual(parseRoute('#/camino/mru'), { page: 'camino', id: 'mru', moment: null });
});
