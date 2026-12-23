// Lo que el tutor sabe sin internet, en este orden: el ejercicio que quedó
// abierto, los problemas con datos (los resuelve y comprueba el motor), las fichas
// revisadas de concepto y, por último, el resumen del tema con sus fórmulas y dónde
// figura en el programa del MEC. Ningún número de una respuesta sale de otro lado.
import { respuestaDelMotor } from './motor/bot.js';
import { leerMensaje } from './motor/conversar.js';
import { responderConcepto } from './motor/conceptos.js';
import { TOPICS, pickLang, normalize } from '../curriculum/topics/index.js';
import { topicById, topicCurriculum } from '../curriculum/topics/recorrido.js';
import { COURSES, GUIDE_SCHEDULES, courseTopicIds } from '../curriculum/curriculum.js';
import { contentById } from '../curriculum/route.js';
import { SOURCES } from '../curriculum/sources.js';
import { generateExercise, checkAnswer, fmt } from '../curriculum/practice.js';

const L = (lang, es, gn) => (lang === 'es' ? es : gn);

/* ---------- ¿De qué tema habla? ---------- */

// Palabras que aparecen en muchos temas: suman poco y solas no deciden.
const WEAK = new Set(['cae', 'gravedad', 'grados', 'masa', 'peso', 'imagen', 'foco', 'mecanica', 'momento', 'escala',
  'unidad', 'acelera', 'alcanza', 'normal', 'vacio', 'hacia abajo', 'brazo', 'modulo', 'sol', 'luna', 'universal',
  'atraccion', 'continua', 'elastico', 'coeficiente', 'junta', 'consumo', 'capacidad', 'rendimiento', 'ciclo',
  'resultante', 'convertir', 'conversion', 'km/h', 'grave', 'serie', 'paralelo', 'rayo', 'trayectoria', 'posicion',
  'propagacion', 'mezcla', 'flujo', 'escalar', 'prefijo', 'concurrentes', 'calesita', 'vueltas', 'alarga', 'estira']);
// El tiro parabólico tiene sus propias herramientas en chatTools.js (gráfico, simulación, práctica).
const PARABOLIC = /parabol|proyectil|tiro oblicuo|alcance|altura maxima|tiempo de vuelo|angulo optimo|\bdron|basquet|paredon|\bv0|\bvx\b|\bvy\b|lanzamiento|componente (?:horizontal|vertical)|yvate|mombyry/;

const KEYWORD_TESTS = TOPICS.filter(topic => topic.id !== 'movimiento-parabolico').map(topic => ({
  topic,
  tests: (topic.keywords ?? []).map(word => {
    const key = normalize(word);
    const escaped = key.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    return { key, re: new RegExp(`(?:^|[^a-z0-9])${escaped}(?:s|es)?(?=$|[^a-z0-9])`), weight: WEAK.has(key) ? 0.4 : key.includes(' ') ? 2 : 1 };
  }),
}));

/** Tema de Física del que habla el texto (o null si no queda claro). */
export function detectTopic(text) {
  const s = normalize(text);
  if (!s || PARABOLIC.test(s)) return null;
  if (/\d+\s*(?:°|grados?)\b/.test(s) && /m\s*\/\s*s/.test(s) && !/celsius|fahrenheit|kelvin|°\s*[cf]\b/.test(s)) return null;
  let best = null;
  for (const { topic, tests } of KEYWORD_TESTS) {
    const score = tests.reduce((sum, test) => sum + (test.re.test(s) ? test.weight : 0), 0);
    if (score >= 1 && (!best || score > best.score)) best = { topic, score };
  }
  return best?.topic ?? null;
}

/* ---------- Cita del MEC ---------- */

function mecCitation(topic, lang) {
  const { placements } = topicCurriculum(topic.id);
  if (!placements.length) return '';
  const lines = placements.slice(0, 2).map(({ course, capacity }) => {
    const where = `${pickLang(course.name, lang)} (${pickLang(course.planName, lang)})`;
    const cap = capacity.n ? L(lang, `capacidad ${capacity.n}`, `capacidad ${capacity.n}`) : L(lang, 'cronograma', 'cronograma');
    const source = course.base
      ? `${SOURCES.A.resolution}, ${pickLang(SOURCES.A.short, lang)}, ${course.base.pages}`
      : `${pickLang(SOURCES.C.short, lang)}, ${GUIDE_SCHEDULES[course.id]?.pages ?? ''}`;
    const prio = course.prio ? (capacity.prio !== null ? L(lang, ` · Priorizado 2021 (n.º ${capacity.prio})`, ` · Priorizado 2021 (n.º ${capacity.prio})`) : '') : '';
    return `${where}, ${cap}: “${capacity.text}” — ${source}${prio}.`;
  });
  const extra = placements.length - 2;
  const more = extra > 0 ? L(lang, ` (y ${extra} ${extra === 1 ? 'lugar' : 'lugares'} más del programa)`, ` (ha ${extra} ambue programa-pe)`) : '';
  return `${L(lang, 'Según el MEC', 'MEC he’iháicha')}: ${lines.join(' ')}${more}`;
}

// Solo los contenidos del recorrido tienen su propia pantalla para explorar.
function whereToOpen(topic, lang) {
  const contenido = contentById(topic.id), nombre = contenido && pickLang(contenido.short, lang);
  return nombre ? L(lang, `Para verlo en movimiento: Mi camino → ${nombre} → Explorá.`, `Rehecha hag̃ua omýiva: Che rape → ${nombre} → Eha’ã.`) : '';
}
const nombreCorto = (topic, lang) => { const nombre = pickLang(topic.name, lang), sigla = /\(([A-Z]{2,5})\)/.exec(nombre)?.[1]; return sigla ?? nombre.replace(/\s*\(.*?\)/g, '').replace(/^[A-ZÁÉÍÓÚ](?=[a-zñáéíóú])/, x => x.toLowerCase()); };

/* ---------- Explicación ---------- */

function explain(topic, lang, detailed, onlyFormulas) {
  const formulas = topic.formulas.map(item => `${item.f}  (${pickLang(item, lang).replace(/\.$/, '')})`);
  if (onlyFormulas) {
    return [`${L(lang, 'Fórmulas de', 'Fórmula-kuéra')} ${pickLang(topic.name, lang)}:`, ...formulas.map(line => `• ${line}`), '', mecCitation(topic, lang)].join('\n');
  }
  const parts = [
    `${pickLang(topic.name, lang)}: ${pickLang(topic.tagline, lang)}.`,
    ...pickLang(topic.summary, lang).map(line => `• ${line}`),
    '',
    `${L(lang, 'Fórmulas', 'Fórmula-kuéra')}:`,
    ...formulas.slice(0, detailed ? formulas.length : 3).map(line => `• ${line}`),
    '',
    `${L(lang, 'En la vida real', 'Tekove añetéme')}: ${pickLang(topic.example, lang)}`,
  ];
  if (detailed) {
    parts.push(`${L(lang, 'Error común', 'Javy ojehujepíva')}: ${pickLang(topic.mistake, lang)}`);
    if (topic.experiment) parts.push(`${L(lang, 'Experiencia para hacer', 'Experiencia rejapo hag̃ua')}: ${pickLang(topic.experiment, lang)}`);
  }
  parts.push('', ...[mecCitation(topic, lang), whereToOpen(topic, lang)].filter(Boolean));
  parts.push(L(lang, `¿Seguimos? Pedime "un ejercicio de ${nombreCorto(topic, lang)}" o escribí tu problema con sus datos y lo resolvemos.`,
    `¿Jasegi? Ejerure "peteĩ ejercicio ${nombreCorto(topic, lang)}" térã ehai nde problema umi dato reheve ha jaresolve.`));
  return parts.join('\n');
}

/* ---------- Ejercicios generados ---------- */

const randomSeed = () => Math.floor(Math.random() * 1e9) + 1;

function exerciseText(topic, exercise, lang) {
  const data = exercise.data.map(item => `${item.sym} = ${item.value}${item.unit ? ` ${item.unit}` : ''}`).join(' ; ');
  return [
    L(lang, `Ejercicio de ${pickLang(topic.name, lang)}:`, `Ejercicio ${pickLang(topic.name, lang)}:`),
    pickLang(exercise.prompt, lang),
    `${L(lang, 'Datos', 'Dato-kuéra')}: ${data}`,
    L(lang, `Calculá ${exercise.ask}${exercise.unit ? ` (en ${exercise.unit})` : ''} y escribime solo el número. Si te trabás, escribí "pista" o "resolución".`,
      `Ecalcula ${exercise.ask}${exercise.unit ? ` (${exercise.unit}-pe)` : ''} ha ehai chéve número año. Rejejokóramo, ehai "pista" térã "resolución".`),
  ].join('\n');
}

function newExercise(topic, lang) {
  const genId = topic.practice[Math.floor(Math.random() * topic.practice.length)];
  const seed = randomSeed();
  const exercise = generateExercise(genId, seed);
  if (!exercise) return null;
  return { message: exerciseText(topic, exercise, lang), widget: { type: 'topic-exercise', topicId: topic.id, genId, seed } };
}

function resolution(exercise, lang) {
  return [`${L(lang, 'Resolución', 'Resolución')}:`, ...exercise.steps.map((line, index) => `${index + 1}. ${line}`)].join('\n');
}

/** Un ejercicio del tema con su solución, para el que pide un ejemplo. */
function ejemploResuelto(topic, lang) {
  const exercise = generateExercise(topic.practice[Math.floor(Math.random() * topic.practice.length)], randomSeed());
  if (!exercise) return null;
  const datos = exercise.data.map(item => `${item.sym} = ${item.value}${item.unit ? ` ${item.unit}` : ''}`).join(' ; ');
  return {
    message: [
      L(lang, `Un ejemplo de ${nombreCorto(topic, lang)}:`, `Peteĩ techapyrã, ${nombreCorto(topic, lang)}:`),
      pickLang(exercise.prompt, lang), `${L(lang, 'Datos', 'Dato-kuéra')}: ${datos}`, '', resolution(exercise, lang), '',
      L(lang, '¿Otro ejemplo? Escribí «otro». Para resolver uno vos, escribí «ejercicio».', '¿Ambue techapyrã? Ehai «ambue». Reresolve hag̃ua peteĩ nde, ehai «ejercicio».'),
    ].join('\n'),
    widget: { type: 'topic', topicId: topic.id, paso: 'ejemplo' },
  };
}

/** «No entendí»: las ideas del tema en corto y qué parte aclarar. */
function porOtroLado(topic, lang) {
  return {
    message: [
      L(lang, `Probemos por otro lado. Las ideas de ${nombreCorto(topic, lang)}, en corto:`, `Ñañeha’ã ambue hendáicha. ${pickLang(topic.name, lang)} rehegua, mbykymi:`),
      ...pickLang(topic.summary, lang).map(line => `• ${line}`), '',
      `${L(lang, 'En la vida real', 'Tekove añetéme')}: ${pickLang(topic.example, lang)}`, '',
      L(lang, '¿Qué palabra o qué parte no te cierra? Escribímela y la vemos. O pedime «un ejemplo».', '¿Mba’e ñe’ẽ térã mba’e parte-pa nderesakãi? Ehai chéve ha jahecha. Térã ejerure «peteĩ techapyrã».'),
    ].join('\n'),
    widget: { type: 'topic', topicId: topic.id, paso: 'de-nuevo' },
  };
}

function seguirCon(clase, { tema, widget }, lang) {
  const resumen = () => ({ message: explain(tema, lang, false, clase === 'formulas'), widget: { type: 'topic', topicId: tema.id, paso: 'resumen' } });
  if (clase === 'ejemplo' || clase === 'otro' && widget.paso === 'ejemplo' || clase === 'mas' && widget.paso) return ejemploResuelto(tema, lang);
  if (clase === 'ejercicio' || clase === 'otro' || clase === 'dale' && widget.paso) return newExercise(tema, lang);
  return resumen();
}

// Respuesta del alumno al ejercicio que quedó abierto en la conversación.
function followExercise(open, text, lang) {
  const topic = topicById(open.topicId);
  const exercise = topic && generateExercise(open.genId, open.seed);
  if (!exercise) return null;
  const s = normalize(text);
  const keep = { widget: open };
  const done = { widget: { type: 'topic', topicId: topic.id } };
  if (/^(?:otro|otra|otro ejercicio|dame otro|siguiente|ambue)\b/.test(s)) return newExercise(topic, lang);
  if (/\bpista\b|ayuda|no se como/.test(s)) return { message: `${L(lang, 'Pista', 'Pista')}: ${pickLang(exercise.hint, lang)}\n${L(lang, 'Fórmula', 'Fórmula')}: ${exercise.formula}`, ...keep };
  if (/resolucion|solucion|como se resuelve|me rindo|respuesta correcta|mostrame/.test(s)) {
    return { message: `${resolution(exercise, lang)}\n\n${L(lang, '¿Otro? Escribí "otro".', '¿Ambue? Ehai "otro".')}`, ...done };
  }
  if (!/^\s*(?:(?:es|da|me da|me dio|resultado|respuesta|creo que|ha'?e)\s*)?[-−+]?\d/.test(s)) return null;
  const verdict = checkAnswer(exercise, text);
  if (!verdict.valid) return null;
  if (verdict.correct) {
    return { message: `${L(lang, `¡Correcto! ${exercise.ask} = ${fmt(exercise.answer, exercise.decimals)} ${exercise.unit}.`, `¡Iporã! ${exercise.ask} = ${fmt(exercise.answer, exercise.decimals)} ${exercise.unit}.`)}\n\n${resolution(exercise, lang)}\n\n${L(lang, '¿Otro? Escribí "otro".', '¿Ambue? Ehai "otro".')}`, ...done };
  }
  const why = verdict.unitSlip
    ? L(lang, 'Revisá las unidades: tu número difiere por un factor de 10, 100 o 1000.', 'Ehecha unidad: nde número iñambue 10, 100 térã 1000 rehe.')
    : verdict.signSlip
      ? L(lang, 'Revisá el signo: el número está bien, pero el signo no.', 'Ehecha signo: número oĩ porã, signo katu nahániri.')
      : L(lang, 'Todavía no.', 'Ndaha’éi gueteri.');
  return { message: `${why} ${L(lang, 'Pista', 'Pista')}: ${pickLang(exercise.hint, lang)}\n${L(lang, 'Probá de nuevo, o escribí "resolución".', 'Eñeha’ã jey, térã ehai "resolución".')}`, ...keep };
}

/* ---------- Lista de temas ---------- */

function topicList(lang) {
  const lines = [L(lang, 'Temas de Física de la Educación Media (programa del MEC):', 'Educación Media Física tema-kuéra (MEC programa):')];
  for (const course of COURSES) {
    const names = courseTopicIds(course.id).map(id => pickLang(topicById(id)?.name, lang)).filter(Boolean);
    lines.push(`• ${pickLang(course.name, lang)} (${pickLang(course.planName, lang)}): ${names.join(', ')}.`);
  }
  lines.push('', L(lang, 'Preguntame por cualquiera: "¿qué es la ley de Ohm?", "dame un ejercicio de MRU". Los de Mi camino tienen también para explorar y practicar.',
    'Eporandu chéve oimeraẽre: "¿mba’épa ley de Ohm?", "eme’ẽ peteĩ ejercicio MRU". Che rape-pegua oguereko avei exploración ha práctica.'));
  lines.push(`${L(lang, 'Fuente', 'Fuente')}: ${SOURCES.A.resolution} · ${pickLang(SOURCES.A.short, lang)}; ${pickLang(SOURCES.B.short, lang)}; ${pickLang(SOURCES.C.short, lang)}.`);
  return lines.join('\n');
}

/* ---------- Primero la persona ---------- */

// Con esto el ejercicio del mismo mensaje se resuelve igual; con lo demás, espera.
const LEVES = new Set(['cuidado-nervios', 'cuidado-inutil']);

/** Alguien contó algo grave: eso se contesta antes que cualquier ejercicio. */
function primeroLaPersona(ficha, delMotor, abierto, lang) {
  const partes = [lang === 'es' ? ficha.es : ficha.gn];
  if (delMotor && LEVES.has(ficha.id) && !delMotor.releer) partes.push(delMotor.message);
  else if (delMotor) partes.push(L(lang, 'Tu ejercicio puede esperar: cuando quieras, escribímelo de nuevo y lo vemos.', 'Nde ejercicio ikatu oha’arõ: reipotávo, ehai jey chéve ha jahecha.'));
  return { message: partes.join('\n\n'), widget: { ...(abierto ?? { type: 'topic' }), ficha: ficha.id }, clase: ficha.clase, sinSello: true, seguro: true };
}

/* ---------- Entrada principal ---------- */

const PIDE_PRACTICA = /practic|ejercicio|problema para|ponme a prueba|evaluame|desafiame|eme.?e/;

// Lo que un estudiante contesta para seguir con el mismo tema. Vale el mensaje
// entero: «si» sigue la charla; «si tiro una piedra…» es otra pregunta.
const CORTESIA = /(?:^|[ ,.!?]+)(?:che|por ?fa(?:vor|vorcito)?|porfis|gracias|profe|bro|pues|nomas|ahora|entonces|pyfis)(?=$|[ ,.!?])/g;
const REPREGUNTAS = {
  ejemplo: /^(?:(?:y|si|dale|bueno|a ver|ok) )*(?:(?:me )?(?:das|dame|deci(?:me)?|pone(?:me)?|mostra(?:me)?|ense\S*|quiero|podes darme|por|eme.?e|ehechauka|hay)(?: cheve)? )?(?:(?:un|uno|otro|algun|algunos|mas|petei|ambue|con un) )?(?:ejemplos?|ejemplito|techapyra)(?: (?:mas|facil|de eso|de esto|resuelto|con numeros|de la vida(?: real)?))?$/,
  otro: /^(?:(?:y|si|dale|a ver|dame|quiero|eme.?e) )*(?:otro|otra|uno mas|otro mas|ambue|petei ambue)$/,
  mas: /^(?:(?:si|dale|bueno|y|ok|quiero|heẽ|hee) )*(?:(?:contame|decime|explicame|saber) )?(?:un poco )?(?:mas|segui|segi|sigamos|continua|jasegi|eseg[iu]|emombeuve(?: cheve)?)$/,
  dale: /^(?:si+|sip|dale+|bueno|ok|okey|claro|obvio|de una|genial|vamos|listo|ajam|aja|hee+|nei|neike|(?:si|dale|hee) (?:si|dale|quiero|claro|bueno))$/,
  ejercicio: /^(?:(?:si|dale|bueno|y|quiero|dame|eme.?e) )*(?:(?:un|otro|petei) )?(?:ejercicios?|problemas?|practicar)$/,
  formulas: /^(?:(?:y|dame|cual es|cuales son|que) )*(?:(?:la|las|una|el|su) )?formulas?(?: tiene| es| son| uso)?$/,
  noEntendi: /^(?:(?:pero|y|ah|mm+|no|la verdad|perdon|yo|todavia|igual) )*(?:(?:no|ni) (?:te |lo |la |le )?(?:entend|entiend|capt|cach)\w*(?: (?:nada|bien|mucho|eso|esto|muy bien|ni idea|un pomo))?|no me (?:queda|quedo|quedan) (?:muy )?claro|no me cierra|(?:explica(?:me)?|decime(?:lo)?|contame(?:lo)?|ponelo|deci(?:me)?lo|explicamelo) .{0,12}(?:mejor|facil|simple|sencillo|claro|otra (?:forma|manera)|otra vez|de nuevo|despacio)|mas (?:facil|simple|sencillo|claro|despacio)|(?:de|con) otras? (?:forma|manera|palabras)|como asi|nd[aeio]\S*(?:ntende|kumby|kuaa)\S*(?: mba.?eve)?|(?:e\S+ )?ambue hendaicha|hasy cheve)$/,
  porQue: /^(?:(?:y|pero|ah|ok) )*(?:por ?que|para que|como|mba.?ere(?: piko)?|y eso|y entonces)(?: es eso| pasa eso| es asi| pasa| asi| seria| sirve)?$/,
};
const queSigue = s => { const t = s.replace(CORTESIA, ' ').replace(/[¿?¡!.,;:…"]+/g, ' ').replace(/\s+/g, ' ').trim(); return t ? Object.keys(REPREGUNTAS).find(clase => REPREGUNTAS[clase].test(t)) ?? null : null; };

/** El último tema del que habló el tutor, aunque en el medio haya un «no te entendí». */
function temaAnterior(history) {
  const dichos = [...(history ?? [])].reverse().filter(x => x?.role === 'tutor' || x?.role === 'assistant').slice(0, 3), con = dichos.find(x => x.widget);
  return con?.widget?.topicId ? { tema: topicById(con.widget.topicId), widget: con.widget } : null;
}
// «¿Qué es la ley de Ohm?», «explicame MRU», «fórmulas de trabajo», «Arquímedes».
const PREGUNTA_EL_TEMA = /\b(?:que (?:es|son|significa|dice)|mba.?e(?:pa|hina|icha)?|explic\w+|embyesaka|emyesaka|formulas?|resumen|defin\w+|todo sobre|contame (?:de|sobre)|hablame (?:de|sobre)|para que sirve|como funciona\w*|quiero (?:aprender|estudiar|saber)|ensena\w*)\b/;

/**
 * Respuesta del tutor sin internet, o null si no la tiene. `seguro` dice que
 * contesta justo lo que se preguntó con algo comprobado: entonces no hace falta la
 * IA. `widget` nunca se dibuja, salvo el cuaderno: guarda el tema (y el ejercicio
 * abierto) en la conversación para poder seguirla.
 */
export function topicTutorAnswer(text, history = [], language = 'gn-jopara') {
  const lang = language === 'es' ? 'es' : 'gn-jopara';
  const s = normalize(text);
  if (!s) return null;
  const lastTutor = [...(history ?? [])].reverse().find(item => item?.role === 'tutor' || item?.role === 'assistant');
  const open = lastTutor?.widget?.type === 'topic-exercise' ? lastTutor.widget : null;
  const ficha = responderConcepto(text, { anterior: lastTutor?.widget?.ficha ?? null });
  const resolver = () => respuestaDelMotor(text, lang, id => { const t = topicById(id); return { nombre: t ? pickLang(t.name, lang) : 'Física', cita: t ? mecCitation(t, lang) : '' }; }, history);
  if (ficha?.clase === 'cuidado') return primeroLaPersona(ficha, resolver(), open, lang);
  if (open) {
    const reply = followExercise(open, text, lang);
    if (reply) return { ...reply, seguro: true };
  }
  if (/(?:que|cuales|mba.?e) temas|temario|lista de temas|programa (?:del mec|de fisica)|tema-?kuera|que (?:puedo|podes|se puede) (?:estudiar|aprender|ensenar)/.test(s)) {
    return { message: topicList(lang), widget: { type: 'topic' }, seguro: true };
  }
  // Un problema con datos lo contesta el motor, que comprueba la cuenta, o
  // dice qué le falta: nunca una respuesta por parecido.
  const delMotor = resolver();
  // Un problema con números al que le falta un dato no se contesta con una ficha suelta:
  // se pide el dato. Las fichas de pregunta tramposa y los «por qué» sí van primero.
  const pideElDato = delMotor?.estado === 'falta' && ficha?.clase === 'concepto' && delMotor.motor?.l?.datos.some(q => q.dim) && !/\bpor ?qu[eé]\b|\bmba['’]?[eé]re\b|\bqu[eé] (?:pasa|es|significa)\b|\bes (?:cierto|verdad)\b/i.test(text);
  // Una pregunta que tiene su propia ficha no se contesta con el problema anterior.
  const esOtraCosa = ficha && delMotor?.sigue && (delMotor.ajeno || !['resuelto', 'explica', 'unidad', 'dato'].includes(delMotor.estado));
  if (delMotor && !esOtraCosa && !(delMotor.releer && ficha && !pideElDato)) return { message: delMotor.message, widget: delMotor.widget ?? { type: 'topic', ...(delMotor.tema ? { topicId: delMotor.tema } : {}) }, seguro: true, sinSello: ['duda', 'falta', 'nose'].includes(delMotor.estado), ...(delMotor.releer ? { releer: true } : {}) };
  const antes = temaAnterior(history), sigue = antes?.tema ? queSigue(s) : null;
  if (sigue === 'noEntendi') return { ...porOtroLado(antes.tema, lang), seguro: true };
  if (ficha) return { message: lang === 'es' ? ficha.es : ficha.gn, widget: { type: 'topic', ficha: ficha.id, ...(ficha.tema ? { topicId: ficha.tema } : {}) }, clase: ficha.clase, seguro: true };

  if (sigue && sigue !== 'porQue') {
    const respuesta = seguirCon(sigue, antes, lang);
    if (respuesta) return { ...respuesta, seguro: true };
  }
  const named = detectTopic(text), topic = named ?? (sigue ? antes.tema : null);
  if (!topic) return null;
  const conDatos = leerMensaje(text).datos.some(q => q.dim);
  if (PIDE_PRACTICA.test(s) && !conDatos) {
    const exercise = newExercise(topic, lang);
    if (exercise) return { ...exercise, seguro: true };
  }
  if (/\b(?:ejemplos?|techapyra)\b/.test(s) && !conDatos) {
    const ejemplo = ejemploResuelto(topic, lang);
    if (ejemplo) return { ...ejemplo, seguro: true };
  }
  const detailed = /completo|completa|detallad|paso a paso|desde cero|todo sobre|explica(?:me)? bien|mas detalle|resumen/.test(s);
  const onlyFormulas = /formula/.test(s) && !/explica|que es|que son/.test(s);
  const widget = { type: 'topic', topicId: topic.id, paso: 'resumen' }, message = explain(topic, lang, detailed, onlyFormulas);
  // Pregunta por el tema: el resumen es la respuesta. Si solo lo nombra, se dice
  // que es lo más cercano que hay y se deja paso a la IA.
  const directa = !conDatos && named && (PREGUNTA_EL_TEMA.test(s) || s.split(' ').length <= 4);
  if (directa) return { message, widget, seguro: true };
  return { message: `${L(lang, 'No tengo una respuesta justa para eso. Lo más cercano que tengo es este resumen:', 'Ndarekói peteĩ ñembohovái upevarã. Pe resumen hi’aguĩvéva ha’e kóva:')}\n\n${message}`, widget };
}
