// Contenido de los 13 contenidos del recorrido: temas, casos, retos y práctica.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUTE_IDS } from '../src/curriculum/route.js';
import { contentDetail } from '../src/curriculum/content.js';
import { CASES } from '../src/curriculum/cases.js';
import { CHALLENGES } from '../src/curriculum/challenges.js';
import { ROUTE_TOPICS as TOPICS, topicById, topicCurriculum, normalize } from '../src/curriculum/topics/recorrido.js';
import { TOPICS as CATALOG, topicById as catalogTopic } from '../src/curriculum/topics/index.js';
import { GENERATOR_IDS, generateExercise, parseUserNumber } from '../src/curriculum/practice.js';

const G = 9.8;
const rad = deg => deg * Math.PI / 180;

// Tabla de la especificación: simulador y lecturas de cada contenido.
const SPEC = {
  mru: ['motion', 'mru', ['tiempoLlegada', 'velocidad', 'distancia']],
  mruv: ['motion', 'mruv', ['distanciaFrenado', 'tiempoFrenado', 'velocidadFinal']],
  'caida-libre': ['freefall', 'drop', ['tiempoCaida', 'velocidadFinal', 'alturaMaxima']],
  'movimiento-parabolico': ['projectile', 'free', ['alcance', 'alturaMaxima', 'angulo', 'velocidad']],
  'movimiento-circular': ['circular', 'calesita', ['aceleracionCentripeta', 'velocidad', 'periodo']],
  'parabolico-progresivo': ['projectile', 'penal', ['alturaEnArco', 'gol', 'tiempoAlArco']],
  newton: ['incline', 'rampa', ['fuerzaConstante', 'aceleracion']],
  'fuerzas-paralelas': ['parallel', 'palo', ['apoyoIzquierdo', 'apoyoDerecho']],
  momento: ['lever', 'subibaja', ['momentoNeto', 'equilibrio']],
  trabajo: ['work', 'carro', ['trabajo']],
  potencia: ['power', 'bomba', ['potencia', 'tiempo']],
  energia: ['energy', 'loma', ['velocidadAbajo', 'energiaMecanica']],
  pascal: ['hydraulic', 'gato', ['fuerzaEntrada', 'fuerzaSalida', 'carreraEntrada']],
};

const PARENTS = {
  'parabolico-progresivo': 'movimiento-parabolico',
  'fuerzas-paralelas': 'equilibrio',
  momento: 'equilibrio',
  trabajo: 'energia',
  potencia: 'energia',
  pascal: 'hidrostatica',
};

const routeTopics = () => ROUTE_IDS.map(topicById);
const routeGenerators = () => [...new Set(routeTopics().flatMap(topic => topic.practice))];
const filled = value => typeof value === 'string' && value.trim().length > 0;

function bilingual(value, where) {
  assert.ok(filled(value?.es), `${where}: falta es`);
  assert.ok(filled(value?.gn), `${where}: falta gn`);
}

// Todos los textos en castellano y jopara de un objeto, con su ubicación.
function texts(node, where, out = []) {
  if (Array.isArray(node)) node.forEach((item, i) => texts(item, `${where}[${i}]`, out));
  else if (node && typeof node === 'object') {
    for (const [key, item] of Object.entries(node)) {
      if (key === 'es' || key === 'gn') for (const text of [item].flat()) out.push({ where: `${where}.${key}`, text });
      else texts(item, `${where}.${key}`, out);
    }
  }
  return out;
}

const allTexts = () => {
  const out = [];
  for (const topic of routeTopics()) texts(topic, topic.id, out);
  texts(CASES, 'CASES', out);
  texts(CHALLENGES, 'CHALLENGES', out);
  for (const id of routeGenerators()) for (let seed = 1; seed <= 40; seed++) {
    const exercise = generateExercise(id, seed);
    texts({ prompt: exercise.prompt, hint: exercise.hint }, `${id}#${seed}`, out);
  }
  return out;
};

test('los 13 ids resuelven tema, caso y reto sin romper el catálogo', () => {
  assert.equal(ROUTE_IDS.length, 13);
  for (const id of ROUTE_IDS) {
    assert.ok(topicById(id), `${id}: falta el tema`);
    assert.ok(CASES[id], `${id}: falta el caso`);
    assert.ok(CHALLENGES[id], `${id}: falta el reto`);
    assert.equal(contentDetail(id).topic, topicById(id));
  }
  assert.deepEqual(Object.keys(CASES).sort(), [...ROUTE_IDS].sort());
  assert.deepEqual(Object.keys(CHALLENGES).sort(), [...ROUTE_IDS].sort());
  assert.equal(new Set(TOPICS.map(topic => topic.id)).size, TOPICS.length, 'ids repetidos');
  for (const id of ['equilibrio', 'hidrostatica']) assert.ok(topicById(id), `${id} sigue en el catálogo`);
});

test('los temas nuevos toman el lugar curricular de su tema padre', () => {
  for (const [id, parent] of Object.entries(PARENTS)) {
    assert.ok(topicCurriculum(id).placements.length > 0, id);
    assert.deepEqual(topicCurriculum(id), topicCurriculum(parent), id);
  }
});

test('cada tema tiene simulador, para qué sirve, resumen, práctica y tres preguntas', () => {
  for (const topic of routeTopics()) {
    const [type, mode] = SPEC[topic.id];
    assert.deepEqual(topic.sim, { type, mode }, `${topic.id}: sim`);
    for (const key of ['name', 'tagline', 'why', 'example', 'mistake']) bilingual(topic[key], `${topic.id}.${key}`);
    assert.ok([2, 3].includes(topic.summary.es.length), `${topic.id}: de 2 a 3 ideas`);
    assert.equal(topic.summary.es.length, topic.summary.gn.length, `${topic.id}: resumen desparejo`);
    assert.ok([...topic.summary.es, ...topic.summary.gn].every(filled), `${topic.id}: línea vacía`);
    for (const formula of topic.formulas) { assert.ok(filled(formula.f)); bilingual(formula, `${topic.id}: ${formula.f}`); }

    assert.ok(topic.practice.length >= 3, `${topic.id}: faltan generadores`);
    for (const id of topic.practice) assert.ok(GENERATOR_IDS.includes(id), `${topic.id}: generador ${id}`);

    assert.ok(topic.quiz.length >= 3, `${topic.id}: faltan preguntas`);
    topic.quiz.forEach((question, i) => {
      const where = `${topic.id}.quiz[${i}]`;
      bilingual(question.q, `${where}.q`);
      bilingual(question.why, `${where}.why`);
      assert.ok(question.options.length >= 3, `${where}: opciones`);
      question.options.forEach((option, j) => bilingual(option, `${where}.options[${j}]`));
      assert.equal(new Set(question.options.map(option => option.es)).size, question.options.length, `${where}: opciones repetidas`);
      assert.ok(Number.isInteger(question.a) && question.options[question.a], `${where}: respuesta correcta`);
    });
  }
});

test('cada letra de cada fórmula está explicada en symbols', () => {
  // Una letra, con su subíndice (F_{1}, v0); sen, cos y tan no son letras sueltas.
  const letters = formula => formula.replace(/sen|cos|tan/g, ' ').match(/\p{L}(?:_\{[^}]*\}|0)?/gu) ?? [];
  for (const topic of routeTopics()) {
    const known = new Set(topic.symbols.map(symbol => symbol.sym));
    for (const symbol of topic.symbols) {
      bilingual(symbol, `${topic.id}: ${symbol.sym}`);
      assert.equal(typeof symbol.unit, 'string', `${topic.id}: unidad de ${symbol.sym}`);
    }
    for (const { f } of topic.formulas) for (const letter of letters(f)) {
      assert.ok(known.has(letter), `${topic.id}: falta explicar ${letter} de «${f}»`);
    }
  }
});

test('cada caso tiene de 4 a 6 pasos y predice antes de explicar', () => {
  for (const id of ROUTE_IDS) {
    const item = CASES[id];
    bilingual(item.title, `${id}.title`);
    bilingual(item.closing, `${id}.closing`);
    assert.ok(item.steps.length >= 4 && item.steps.length <= 6, `${id}: ${item.steps.length} pasos`);
    const first = item.steps.findIndex(step => step.ask);
    assert.ok(first >= 0 && first < item.steps.length - 1, `${id}: falta predecir antes de explicar`);
    item.steps.forEach((step, i) => {
      bilingual(step.text, `${id}.steps[${i}].text`);
      if (!step.ask) return;
      const { q, options, a, yes, no } = step.ask;
      for (const [key, value] of Object.entries({ q, yes, no })) bilingual(value, `${id}.steps[${i}].${key}`);
      assert.ok(options.length >= 2, `${id}: opciones`);
      options.forEach((option, j) => bilingual(option, `${id}.steps[${i}].options[${j}]`));
      assert.ok(Number.isInteger(a) && options[a], `${id}: respuesta correcta`);
    });
  }
});

test('la respuesta correcta de los casos está repartida entre las tres posiciones', () => {
  const positions = ROUTE_IDS.flatMap(id => CASES[id].steps.filter(step => step.ask).map(step => step.ask.a));
  for (let pos = 0; pos < 3; pos += 1) {
    const count = positions.filter(a => a === pos).length;
    assert.ok(count > 0 && count <= positions.length / 2, `posición ${pos}: ${count} de ${positions.length}`);
  }
});

test('cada reto usa una lectura de la tabla y tiene sus textos', () => {
  for (const id of ROUTE_IDS) {
    const challenge = CHALLENGES[id];
    assert.ok(SPEC[id][2].includes(challenge.metric), `${id}: lectura ${challenge.metric}`);
    assert.ok(Number.isFinite(challenge.target) && challenge.tolerance >= 0, `${id}: meta`);
    assert.equal(typeof challenge.unit, 'string');
    for (const key of ['text', 'near', 'success', 'how']) bilingual(challenge[key], `${id}.${key}`);
  }
  assert.equal(CHALLENGES.mru.text.es, 'La parada está a 75 m. ¿A qué velocidad tiene que ir el colectivo para llegar en 5 segundos justos?');
  assert.equal(CHALLENGES.mru.metric, 'tiempoLlegada');
  assert.equal(CHALLENGES.mru.target, 5);
});

test('cada reto se cumple con los valores anotados', () => {
  const heightAt = (v, deg, x) => {
    const t = x / (v * Math.cos(rad(deg)));
    return v * Math.sin(rad(deg)) * t - G * t * t / 2;
  };
  const ramp = (m, deg, mu) => m * G * (Math.sin(rad(deg)) + mu * Math.cos(rad(deg)));
  const circle = (r, period) => (2 * Math.PI * r / period) ** 2 / r;
  const readings = {
    mru: [75 / 15],
    mruv: [20 ** 2 / (2 * 5)],
    'caida-libre': [Math.sqrt(2 * 20 / G), Math.sqrt(2 * 19.6 / G)],
    'movimiento-parabolico': [20 ** 2 * Math.sin(rad(90)) / G, 20 ** 2 * Math.sin(rad(84)) / G],
    'movimiento-circular': [circle(2, 8), circle(3, 10), circle(1.5, 7)],
    'parabolico-progresivo': [heightAt(20, 19, 11), heightAt(20, 20, 11), heightAt(22, 18, 11)],
    newton: [ramp(20, 25, 0.1), ramp(40, 9, 0.1), ramp(20, 30, 0)],
    'fuerzas-paralelas': [20 * G * (2 - 1.5) / 2, 20 * G * (1 - 0.75) / 1],
    momento: [Math.abs(30 * G * 1.5 - 45 * G * 1) < 0.5 ? 1 : 0],
    trabajo: [40 * 5 * Math.cos(rad(180)), 50 * 8 * Math.cos(rad(120))],
    potencia: [1000 * G * 10 / 100, 2000 * G * 10 / 200],
    energia: [Math.sqrt(2 * G * 2.5)],
    pascal: [4900 * 4 / 100, 4900 * 2 / 50],
  };
  for (const id of ROUTE_IDS) for (const value of readings[id]) {
    const { target, tolerance } = CHALLENGES[id];
    assert.ok(Math.abs(value - target) <= tolerance + 1e-9, `${id}: ${value} no llega a ${target} ± ${tolerance}`);
  }
});

// Cada entrada devuelve [lado izquierdo, lado derecho] de una relación física que
// la respuesta `x` tiene que cumplir, armada solo con los datos del enunciado.
const CHECKS = {
  'mru-distance': (v, x) => [x, Array.from({ length: v.t }, () => v.v).reduce((sum, step) => sum + step, 0)],
  'mru-time': (v, x) => [x * v.v, v.d],
  'mru-meet': (v, x) => [v['v_{1}'] * x + v['v_{2}'] * x, v.D],
  'mruv-final-speed': (v, x) => [(x - v['v_{0}']) / v.t, v.a],
  'mruv-distance': (v, x) => [x, (0 + v.a * v.t) / 2 * v.t],
  'mruv-brake': (v, x) => [x, v['v_{0}'] / 2 * (v['v_{0}'] / -v.a)],
  'ff-time': (v, x) => [v.g * x * x / 2, v.h],
  'ff-speed': (v, x) => [x * x / (2 * v.g), v.g * v.t * v.t / 2],
  'ff-hmax': (v, x) => [Math.sqrt(2 * v.g * x), v['v_{0}']],
  'proj-range': (v, x) => [x, v['v_{0}'] * Math.cos(rad(v['θ'])) * (2 * v['v_{0}'] * Math.sin(rad(v['θ'])) / v.g)],
  'proj-hmax': (v, x) => [Math.sqrt(2 * G * x), v['v_{0}'] * Math.sin(rad(v['θ']))],
  'proj-time': (v, x) => [v['v_{0}'] * Math.sin(rad(v['θ'])) * x, G * x * x / 2],
  'circ-period': (v, x) => [x * v.n, v.t],
  'circ-speed': (v, x) => [x * v.T, 2 * Math.PI * v.r],
  'circ-accel': (v, x) => [x, (v.v / v.r) ** 2 * v.r],
  'circ-force': (v, x) => [x, v.m * (v.v / v.r) ** 2 * v.r],
  'penal-height': projectileHeight,
  'penal-barrier': projectileHeight,
  'penal-time': (v, x) => [v['v_{0}'] * Math.cos(rad(v['θ'])) * x, v.x],
  'newton-ramp-up': (v, x) => [x - v.m * v.g * Math.sin(rad(v['θ'])), v['μ'] * v.m * v.g * Math.cos(rad(v['θ']))],
  'newton-table': (v, x) => [v['m_{2}'] * v.g - v['m_{1}'] * x, v['m_{2}'] * x],
  'newton-incline': (v, x) => [v.g * Math.sin(rad(v['θ'])) - x, v['μ'] * v.g * Math.cos(rad(v['θ']))],
  'newton-atwood': (v, x) => [x, (2 * v['m_{1}'] * v['m_{2}'] * G / (v['m_{1}'] + v['m_{2}'])) / v['m_{2}'] - G],
  'newton-accel': (v, x) => [v.m * x, v.F],
  'newton-force': (v, x) => [x / v.m, v.a],
  'newton-weight': (v, x) => [x / v.m, v.g],
  'par-support': (v, x) => [x + v.m * v.g * v['d_{1}'] / v.L, v.m * v.g],
  'par-position': (v, x) => [(v.P - v['F_{1}']) * v.L, v.P * x],
  'par-resultant': (v, x) => [v['F_{1}'] * x, v['F_{2}'] * (v.L - x)],
  'eq-torque': (v, x) => [x / v.d, v.F],
  'torque-seesaw': (v, x) => [v['m_{2}'] * G * x, v['m_{1}'] * G * v['d_{1}']],
  'torque-net': (v, x) => [x, v.g * Math.max(v['m_{2}'] * v['d_{2}'] - v['m_{1}'] * v['d_{1}'], v['m_{1}'] * v['d_{1}'] - v['m_{2}'] * v['d_{2}'])],
  'work-motor': workDone,
  'work-resistive': workDone,
  'work-angle': workDone,
  'pump-power': (v, x) => [x * v.t, v.V * v.g * v.h],
  'pump-time': (v, x) => [x * v['P_{útil}'], v.V * v.g * v.h],
  'pump-motor': (v, x) => [x * v['η'] / 100, v['P_{útil}']],
  'en-potential': (v, x) => [x / v.h, v.m * v.g],
  'en-speed-from-height': (v, x) => [x * x / (2 * v.g), v.h],
  'en-mechanical': (v, x) => [x - v.m * v.g * v.h, v.m * v.v * v.v / 2],
  'en-kinetic': (v, x) => [2 * x / v.m, v.v * v.v],
  'pascal-force': (v, x) => [x / v['A_{2}'], v['F_{1}'] / v['A_{1}']],
  'pascal-area': (v, x) => [v['F_{2}'] / x, v['F_{1}'] / v['A_{1}']],
  'pascal-stroke': (v, x) => [x * v['A_{1}'], v['d_{2}'] * v['A_{2}']],
};

function projectileHeight(v, x) {
  const t = v.x / (v['v_{0}'] * Math.cos(rad(v['θ'])));
  return [x, v['v_{0}'] * Math.sin(rad(v['θ'])) * t - v.g * t * t / 2];
}

function workDone(v, x) {
  return [x, v.F * Math.cos(rad(v['θ'])) * v.d];
}

test('los generadores de los 13 dan resultados finitos y físicamente consistentes', () => {
  for (const id of routeGenerators()) {
    const check = CHECKS[id.replace(/^ruta-/, '')];
    assert.ok(check, `${id}: falta su comprobación`);
    for (let seed = 1; seed <= 40; seed++) {
      const exercise = generateExercise(id, seed);
      const values = Object.fromEntries(exercise.data.map(item => [item.sym, parseUserNumber(item.value)]));
      assert.ok(Number.isFinite(exercise.answer), `${id}#${seed}: respuesta`);
      const [left, right] = check(values, exercise.answer);
      assert.ok(Math.abs(left - right) <= 1e-6 * Math.max(1, Math.abs(right)), `${id}#${seed}: ${left} ≠ ${right}`);
      if (!id.startsWith('work-')) assert.ok(exercise.answer > 0 || (id === 'torque-net' && exercise.answer === 0), `${id}#${seed}: signo`);
      bilingual(exercise.prompt, `${id}#${seed}.prompt`);
      bilingual(exercise.hint, `${id}#${seed}.hint`);
      assert.notEqual(exercise.hint.es, `Usá ${exercise.formula}.`, `${id}: la pista tiene que dar un primer paso`);
    }
  }
});

test('el tutor sigue con el catálogo de siempre: los textos del recorrido van aparte', () => {
  for (const id of ['parabolico-progresivo', 'fuerzas-paralelas', 'momento', 'trabajo', 'potencia', 'pascal']) {
    assert.equal(catalogTopic(id), null, id);
    assert.ok(topicById(id), id);
  }
  for (const topic of CATALOG) for (const id of topic.practice) assert.ok(!id.startsWith('ruta-'), `${topic.id}: ${id}`);
});

test('textos: sin matemática, sin reproches, sin emojis y con coma decimal', () => {
  for (const { where, text } of allTexts()) {
    assert.ok(filled(text), `${where}: texto vacío`);
    const plain = normalize(text);
    assert.doesNotMatch(plain, /matematic/, where);
    assert.doesNotMatch(plain, /incorrect|fallaste|perdiste|mal hecho/, where);
    assert.doesNotMatch(text, /\p{Extended_Pictographic}/u, where);
    assert.doesNotMatch(text, /\d\.\d/, `${where}: usar coma decimal`);
  }
});

test('«Entendé» arranca liviano: 2 o 3 ideas sin cuentas y lo demás en «Para saber más»', () => {
  for (const topic of routeTopics()) {
    for (const language of ['es', 'gn']) {
      assert.ok([2, 3].includes(topic.summary[language].length), `${topic.id}: ideas ${language}`);
      for (const line of topic.summary[language]) assert.doesNotMatch(line, /=/, `${topic.id}: ${line}`);
      assert.ok(topic.more?.[language]?.length && topic.more[language].every(filled), `${topic.id}: more ${language}`);
    }
    assert.equal(topic.more.es.length, topic.more.gn.length, `${topic.id}: more desparejo`);
  }
});

test('el ejemplo muestra la cuenta', () => {
  for (const topic of routeTopics()) for (const language of ['es', 'gn']) {
    assert.match(topic.example[language], /=/, `${topic.id}: ejemplo sin cuenta (${language})`);
  }
});

test('cada fórmula que piden los ejercicios está en «Entendé», y MRU empieza por d = v · t', () => {
  assert.equal(topicById('mru').formulas[0].f, 'd = v · t');
  for (const topic of routeTopics()) {
    const shown = new Set(topic.formulas.map(item => item.f));
    for (const id of topic.practice) for (let seed = 1; seed <= 40; seed++) {
      const { formula } = generateExercise(id, seed);
      assert.ok(shown.has(formula), `${topic.id}: falta «${formula}» (${id})`);
    }
  }
});
