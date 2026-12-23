import { createLaunch, maxHeight, range, timeOfFlight } from '../physics/projectileMotion.js';
import { respuestaDelMotor } from './motor/bot.js';
import { leerMensaje } from './motor/conversar.js';

// Herramientas del chat libre que funcionan SIN internet: graficar paso a paso,
// simular en 2D o 3D, comparar ángulos, practicar con corrección, lecciones del
// cuaderno y lista de fórmulas, todas de tiro parabólico. Devuelven un texto corto y
// un "widget" que el chat dibuja.
// Los problemas NO se resuelven acá: los resuelve y comprueba el motor
// (src/ai/motor). Si a un gráfico o una simulación le falta un dato, se usa un valor
// de ejemplo y se dice cuál.

const G_EARTH = 9.8;

const L = (language, es, gn) => (language === 'es' ? es : gn);
export const fmt = (value, digits = 2) => new Intl.NumberFormat('es-PY', { maximumFractionDigits: digits }).format(Number.isFinite(value) ? value : 0);
const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Minúsculas, sin tildes, pero conservando números, comas, puntos y símbolos útiles. */
export function simplify(text) {
  return String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`´]/g, "'").replace(/₀/g, '0').replace(/º/g, '°').replace(/\s+/g, ' ').trim();
}
const num = raw => Number(String(raw).replace(',', '.'));
// ¿Habla de un tiro? Estas herramientas no saben de otra cosa: «ángulo» o «pelota»
// también aparecen en una rampa, un espejo o un choque.
const TIRO = /parabol|proyectil|oblicu|\balcance|trayectoria|\btir(?:o|ar|as|e|ado)\b|\blanz|altura maxima|punto mas alto|componente|\bvuelo\b|\bv0?[xy]\b|\bv0\b|\b[yh] ?max\b/;
const QUIZA_TIRO = /angulo|pelota|yvate|mombyry|°|\bgrados?\b/;
const OPTICA_O_CIRCUITO = /plano inclinad|rampa|reflex|refrac|lente|espejo|circuito|corriente|resistencias|torque|palanca|pendulo|presion|empuje|circular/;
const OTRO_TEMA = /\bluz\b|fuerza|tension|cuerda|energia|trabajo|potencia|momento|onda|sonido|rueda|orbita|calor|temperatura|\bvector/;
const esDeTiro = s => !OPTICA_O_CIRCUITO.test(s) && (TIRO.test(s) || (QUIZA_TIRO.test(s) && !OTRO_TEMA.test(s)));

/** Los datos de un tiro que trae el mensaje, leídos como los lee el motor. */
export function datosDeTiro(text) {
  const l = leerMensaje(text), [v] = l.de('V'), [a] = l.de('G'), alturas = l.de('L'), datos = {};
  if (v) datos.v0 = v.si;
  if (a) datos.angle = a.valor; else if (/horizontal/.test(l.t)) datos.angle = 0;
  if (l.planeta) datos.g = l.planeta.g; else if (l.de('A')[0]) datos.g = l.de('A')[0].si;
  if (alturas.length === 1 && /desde|altura|alto|\bh0?\b/.test(l.t)) datos.h0 = alturas[0].si;
  return datos;
}

const has = (s, regex) => regex.test(s);

/** Detecta la intención principal del mensaje. */
export function detectIntent(text, history = []) {
  const s = simplify(text);
  const lastTutor = [...(history ?? [])].reverse().find(item => item?.role === 'tutor' || item?.role === 'assistant');
  const awaitingPractice = lastTutor?.widget?.type === 'practice' && !lastTutor.widget.checked;
  if (awaitingPractice && /^\s*(?:(?:me (?:da|dio|sale|salio)|es|da|resultado|respuesta|mi respuesta es|creo que|ha'?e)\s*)?[-+]?\d+(?:[.,]\d+)?\s*(?:m\/s|m|s|°|grados|segundos|metros)?\.?\s*$/.test(s)) return 'answer-practice';
  if (has(s, /^(?:ayuda|help|menu|opciones)$|que (?:podes|puedes|sabes) hacer|como (?:te uso|funcionas|me ayudas)|mba'?e(?:pa)? ikatu (?:rejapo|ejapo)|en que me (?:podes|puedes) ayudar/)) return 'help';
  if (has(s, /(?:todas las|hoja de|resumen de|lista de|dame las|cuales son las|mostrame las) formulas|formulario|formulas del (?:tema|movimiento)|fórmula-kuera|formula-kuera/)) return 'formulas';
  if (lastTutor?.widget?.type === 'practice' && has(s, /^(?:(?:dame|quiero|a ver|dale) )?(?:otr[oa]|uno mas|ambue|peteĩve|peteive)(?: mas| ejercicio)?[.!?]*$/)) return 'practice';
  if (has(s, /\bpractica(?:r|mos)\b|dame (?:un|otro) (?:ejercicio|problema)|ponme a prueba|ponele a prueba|evalua(?:me|rme)|tomame (?:un|una)|examen de prueba|quiero (?:practicar|entrenar)|desafiame|ejercicio para resolver|eme'?e(?: che)?(?:ve)? (?:peteĩ|peteí|pete[iĩ]) ejercicio|ñeha'?a|neha'?a/)) return 'practice';
  if (has(s, /\b3d\b|tres dimensiones|tridimensional|en 3 d\b/)) return '3d';
  const twoAngles = (s.match(/\d+(?:[.,]\d+)?\s*(?:°|grados?)/g) ?? []).length >= 2 || /\b(?:30|15|20|25|35|40)\s*(?:y|e|vs|contra|con)\s*(?:60|75|70|65|55|50)\b/.test(s);
  if (has(s, /compar|diferencia entre|embojoja|versus|\bvs\b|cual llega mas lejos/) && (twoAngles || has(s, /angulos?/))) return 'compare';
  if (has(s, /dibuj|grafic|trazar|traza |plano cartesiano|tabla de valores|hacer (?:el|un) grafico|ta'?anga|mbohasa papel|en (?:el|mi) cuaderno.*(?:grafico|curva|parabola)/)) return 'graph';
  if (has(s, /\bsimul|animaci|\banima(?:lo|la|r)\b|lanzalo|hacelo volar/) || (TIRO.test(s) && has(s, /mostrame (?:el|un|como)|quiero ver|\bver (?:el )?lanzamiento|ehechauka/))) return 'simulate';
  if (esDeTiro(s) && has(s, /paso a paso|cuaderno|ensen[a]|explica(?:me)? (?:como|desde cero)|como se (?:calcula|saca|hace|resuelve)|como (?:calculo|saco|resuelvo|hago)|leccion|clase de|aprender a|mbo'?e|embo'?e/)) return 'notebook';
  return null;
}

function askedLabel(asked, lang) {
  const es = { range: 'el alcance horizontal', height: 'la altura máxima', time: 'el tiempo de vuelo', components: 'las componentes de la velocidad', impact: 'la velocidad al llegar al suelo', position: 'la posición en ese instante', v0: 'la velocidad inicial', angle: 'el ángulo', all: 'describir todo el movimiento' };
  const gn = { range: 'alcance horizontal', height: 'altura máxima', time: 'tiempo de vuelo', components: 'componentes de la velocidad', impact: 'velocidad og̃uahẽvo yvýpe', position: 'posición upe instante-pe', v0: 'velocidad inicial', angle: 'ángulo', all: 'movimiento completo' };
  return (lang === 'es' ? es : gn)[asked] ?? (lang === 'es' ? es.all : gn.all);
}

/* ------------------------------------------------------------------ */
/* Lecciones "cuaderno" sin datos                                       */
/* ------------------------------------------------------------------ */

const LESSONS = {
  range: {
    match: /alcance|distancia|lejos|mombyry/,
    es: { title: 'Cómo calcular el alcance', steps: [
      ['1. Datos', ['Anotá v0, el ángulo θ y g (9,8 m/s² en la Tierra).']],
      ['2. Separá la velocidad', ['vx = v0 · cos θ (horizontal)', 'v0y = v0 · sen θ (vertical)']],
      ['3. Tiempo de vuelo', ['Si sale y llega al mismo nivel: T = 2 · v0y / g']],
      ['4. Alcance', ['R = vx · T', 'Atajo: R = v0² · sen(2θ) / g'], 'R = v0² · sen(2θ) / g'],
      ['5. Revisá', ['El resultado va en metros. El máximo alcance es a 45°.']],
    ] },
    gn: { title: 'Mba’éichapa ojecalcula alcance', steps: [
      ['1. Dato-kuéra', ['Ehai v0, ángulo θ ha g (9,8 m/s² Yvy-pe).']],
      ['2. Emboja’o velocidad', ['vx = v0 · cos θ (horizontal)', 'v0y = v0 · sen θ (vertical)']],
      ['3. Tiempo de vuelo', ['Osẽ ha og̃uahẽ jave peteĩ nivel-pe: T = 2 · v0y / g']],
      ['4. Alcance', ['R = vx · T', 'Tape mbykyve: R = v0² · sen(2θ) / g'], 'R = v0² · sen(2θ) / g'],
      ['5. Ehecha jey', ['Resultado oĩ metro-pe. Alcance tuichavéva 45°-pe.']],
    ] },
  },
  height: {
    match: /altura|punto mas alto|yvate/,
    es: { title: 'Cómo calcular la altura máxima', steps: [
      ['1. Solo importa lo vertical', ['v0y = v0 · sen θ']],
      ['2. Arriba vy = 0', ['En el punto más alto el objeto deja de subir.']],
      ['3. Fórmula', ['Hmax = v0y² / (2 · g)', 'Si sale desde una altura h0, sumala: Hmax = h0 + v0y² / (2g)'], 'Hmax = v0y² / (2 · g)'],
      ['4. Tiempo hasta arriba', ['ts = v0y / g']],
      ['5. Revisá', ['Resultado en metros; más ángulo o más v0 → más altura.']],
    ] },
    gn: { title: 'Mba’éichapa ojecalcula altura máxima', steps: [
      ['1. Vertical año', ['v0y = v0 · sen θ']],
      ['2. Yvate vy = 0', ['Punto yvatevévape objeto nojupivéima.']],
      ['3. Fórmula', ['Hmax = v0y² / (2 · g)', 'Osẽ ramo h0 altura guive, embojoapy: Hmax = h0 + v0y² / (2g)'], 'Hmax = v0y² / (2 · g)'],
      ['4. Tiempo yvate peve', ['ts = v0y / g']],
      ['5. Ehecha jey', ['Resultado metro-pe; ángulo térã v0 tuichave → altura tuichave.']],
    ] },
  },
  time: {
    match: /tiempo|tarda|segundos|aravo/,
    es: { title: 'Cómo calcular el tiempo de vuelo', steps: [
      ['1. Velocidad vertical', ['v0y = v0 · sen θ']],
      ['2. Tiempo de subida', ['ts = v0y / g']],
      ['3. Mismo nivel', ['Baja en el mismo tiempo que sube: T = 2 · v0y / g'], 'T = 2 · v0y / g'],
      ['4. Si sale desde una altura h0', ['T = (v0y + √(v0y² + 2 · g · h0)) / g']],
      ['5. Revisá', ['El tiempo va en segundos y no depende de vx.']],
    ] },
    gn: { title: 'Mba’éichapa ojecalcula tiempo de vuelo', steps: [
      ['1. Velocidad vertical', ['v0y = v0 · sen θ']],
      ['2. Tiempo de subida', ['ts = v0y / g']],
      ['3. Peteĩ nivel', ['Oguejy peteĩ tiempo-pe ojupiháicha: T = 2 · v0y / g'], 'T = 2 · v0y / g'],
      ['4. Osẽ ramo h0 altura guive', ['T = (v0y + √(v0y² + 2 · g · h0)) / g']],
      ['5. Ehecha jey', ['Tiempo oĩ segundo-pe ha nodependéi vx-gui.']],
    ] },
  },
  components: {
    match: /componente|vx|vy|descompon|seno|coseno/,
    es: { title: 'Cómo descomponer la velocidad', steps: [
      ['1. Dibujá el vector', ['Una flecha v0 inclinada θ sobre la horizontal.']],
      ['2. Formá un triángulo', ['El cateto horizontal es vx y el vertical es v0y.']],
      ['3. Usá trigonometría', ['vx = v0 · cos θ (cateto adyacente)', 'v0y = v0 · sen θ (cateto opuesto)'], 'vx = v0 · cos θ ; v0y = v0 · sen θ'],
      ['4. Controlá', ['vx² + v0y² = v0² (Pitágoras).']],
      ['5. Error típico', ['Cambiar seno por coseno: el coseno va con el ángulo que toca la horizontal.']],
    ] },
    gn: { title: 'Mba’éichapa jamboja’o velocidad', steps: [
      ['1. Ehai vector', ['Peteĩ flecha v0 ojejoko’íva θ horizontal ári.']],
      ['2. Ejapo triángulo', ['Cateto horizontal ha’e vx ha vertical ha’e v0y.']],
      ['3. Eipuru trigonometría', ['vx = v0 · cos θ (cateto adyacente)', 'v0y = v0 · sen θ (cateto opuesto)'], 'vx = v0 · cos θ ; v0y = v0 · sen θ'],
      ['4. Ehecha jey', ['vx² + v0y² = v0² (Pitágoras).']],
      ['5. Javy ojehujepíva', ['Emoambue seno coseno ndive: coseno oho ángulo opokóva horizontal ndive.']],
    ] },
  },
  horizontal: {
    match: /horizontal(?:mente)?|desde una mesa|desde un edificio|tiro horizontal/,
    es: { title: 'Tiro horizontal paso a paso', steps: [
      ['1. Datos', ['Sale con v0 horizontal (θ = 0°) desde una altura h.']],
      ['2. Vertical: caída libre', ['v0y = 0, entonces h = ½ · g · t²']],
      ['3. Tiempo de caída', ['t = √(2 · h / g)'], 't = √(2 · h / g)'],
      ['4. Alcance', ['R = v0 · t']],
      ['5. Idea clave', ['Tarda lo mismo en caer que un objeto soltado desde la misma altura.']],
    ] },
    gn: { title: 'Tiro horizontal paso a paso', steps: [
      ['1. Dato-kuéra', ['Osẽ v0 horizontal reheve (θ = 0°) h altura guive.']],
      ['2. Vertical: caída libre', ['v0y = 0, upévare h = ½ · g · t²']],
      ['3. Tiempo de caída', ['t = √(2 · h / g)'], 't = √(2 · h / g)'],
      ['4. Alcance', ['R = v0 · t']],
      ['5. Idea clave', ['Ho’a peteĩ tiempo-pe objeto ojepoíva upe altura guive ndive.']],
    ] },
  },
  general: {
    match: /./,
    es: { title: 'Método para cualquier ejercicio', steps: [
      ['1. Leé y dibujá', ['Hacé un dibujo con el punto de salida, la parábola y lo que te piden.']],
      ['2. Datos con unidades', ['v0 (m/s), θ (°), g (m/s²), alturas y distancias (m).']],
      ['3. Separá ejes', ['x: MRU → x = vx · t', 'y: MRUV → y = h0 + v0y · t − ½ g t²']],
      ['4. Elegí la fórmula', ['Alcance, altura máxima o tiempo según lo que piden.']],
      ['5. Sustituí y revisá', ['Reemplazá con cuidado, calculadora en DEG, revisá unidades y sentido.']],
    ] },
    gn: { title: 'Método oimeraẽ ejercicio-pe g̃uarã', steps: [
      ['1. Emoñe’ẽ ha ehai', ['Ejapo peteĩ dibujo punto de salida, parábola ha ojejeruréva reheve.']],
      ['2. Dato unidad reheve', ['v0 (m/s), θ (°), g (m/s²), altura ha distancia (m).']],
      ['3. Emboja’o eje', ['x: MRU → x = vx · t', 'y: MRUV → y = h0 + v0y · t − ½ g t²']],
      ['4. Eiporavo fórmula', ['Alcance, altura máxima térã tiempo, ojejeruréva rupi.']],
      ['5. Emoĩ valor ha ehecha jey', ['Emoĩ porã, calculadora DEG-pe, ehecha unidad ha sentido.']],
    ] },
  },
};

export function lessonNotebook(text, language) {
  const s = simplify(text);
  const key = /horizontal/.test(s) ? 'horizontal' : ['range', 'height', 'time', 'components'].find(item => LESSONS[item].match.test(s)) ?? 'general';
  const lesson = LESSONS[key][language === 'es' ? 'es' : 'gn'];
  return {
    type: 'notebook',
    title: lesson.title,
    params: { v0: 20, angle: key === 'horizontal' ? 0 : 45, g: G_EARTH, h0: key === 'horizontal' ? 10 : 0 },
    steps: lesson.steps.map(([title, lines, formula]) => ({ title, lines, ...(formula ? { formula } : {}) })),
    answer: null,
    lesson: key,
  };
}

/* ------------------------------------------------------------------ */
/* Práctica generada                                                    */
/* ------------------------------------------------------------------ */

export function makePractice(language, seed = Math.random()) {
  const pick = list => list[Math.floor(seed * 997) % list.length];
  const v0 = pick([10, 12, 15, 18, 20, 24, 25, 30]);
  const angle = pick([30, 37, 45, 53, 60]);
  const asked = pick(['range', 'height', 'time']);
  const launch = createLaunch(v0, angle, { gravity: G_EARTH });
  const answer = asked === 'range' ? range(launch) : asked === 'height' ? maxHeight(launch) : timeOfFlight(launch);
  const unit = asked === 'time' ? 's' : 'm';
  const text = L(language,
    `Una pelota sale con v0 = ${v0} m/s y un ángulo de ${angle}° (g = 9,8 m/s², sale y llega al mismo nivel). ¿Cuál es ${askedLabel(asked, 'es')}?`,
    `Peteĩ pelota osẽ v0 = ${v0} m/s ha ángulo ${angle}° reheve (g = 9,8 m/s², osẽ ha og̃uahẽ peteĩ nivel-pe). ¿Mboýpa ${askedLabel(asked, 'gn')}?`);
  return { type: 'practice', params: { v0, angle, g: G_EARTH, h0: 0 }, problem: { asked, answer: round(answer), unit, text } };
}

/** La resolución de una práctica, hecha y comprobada por el motor. */
export function cuadernoDePractica({ params, problem }, language) {
  const n = valor => String(valor).replace('.', ',');
  const texto = `Una pelota sale a ${n(params.v0)} m/s con un ángulo de ${n(params.angle)}° y vuelve al mismo nivel, con una gravedad de ${n(params.g)} m/s². ¿Cuál es ${askedLabel(problem?.asked, 'es')}?`;
  return respuestaDelMotor(texto, language, () => ({ nombre: L(language, 'Resolución en el cuaderno', 'Resolución cuaderno-pe'), cita: '' }))?.widget ?? null;
}

export function checkPractice(widget, value) {
  const expected = widget?.problem?.answer;
  if (!Number.isFinite(expected) || !Number.isFinite(value)) return null;
  // El mismo margen que la práctica de los temas: alcanza para redondear y para g = 10.
  const tolerance = Math.max(0.02 * Math.abs(expected), 0.05);
  return { correct: Math.abs(value - expected) <= tolerance, expected, diff: value - expected };
}

/* ------------------------------------------------------------------ */
/* Preguntas frecuentes de tiro                                         */
/* ------------------------------------------------------------------ */

const FAQ = [
  { pattern: /calculadora|radian|\brad\b|\bdeg\b|me da raro|me sale raro|me da mal el seno|me da negativo el seno/, es: 'Revisá el modo de la calculadora: tiene que estar en DEG (grados). En RAD, sen 30 da −0,99 en vez de 0,5. Probá: sen 30 = 0,5 → si te da eso, está bien configurada.', gn: 'Ehecha calculadora modo: oĩvaerã DEG-pe (grados). RAD-pe, sen 30 ome’ẽ −0,99, ndaha’éi 0,5. Eñeha’ã: sen 30 = 0,5 → upéva osẽ ramo, oĩ porã.' },
  { pattern: /(?:de donde sale|deduc|demostr).*(?:alcance|formula)|por que r ?= ?v0/, es: 'Deducción del alcance: T = 2·v0·sen θ / g y R = vx·T = v0·cos θ · 2·v0·sen θ / g. Como 2·sen θ·cos θ = sen(2θ), queda R = v0²·sen(2θ)/g. Vale solo si sale y llega a la misma altura.', gn: 'Alcance deducción: T = 2·v0·sen θ / g ha R = vx·T = v0·cos θ · 2·v0·sen θ / g. 2·sen θ·cos θ = sen(2θ) rupi, opyta R = v0²·sen(2θ)/g. Ojepuru osẽ ha og̃uahẽ jave peteĩ altura-pe año.' },
  { pattern: /(?:por que|mba'?erepa).*45|45.*(?:mejor|maximo|mas lejos|optimo)|angulo (?:optimo|ideal|perfecto)/, es: 'Porque el alcance depende de sen(2θ), y el seno vale como máximo 1 cuando 2θ = 90°, o sea θ = 45°. Con menos ángulo vuela poco tiempo; con más, avanza poco en x. 45° equilibra las dos cosas (en el modelo sin aire).', gn: 'Alcance odepende sen(2θ)-gui, ha seno tuichavéva ha’e 1, 2θ = 90° jave, he’ise θ = 45°. Ángulo michĩve reheve ovola sa’i tiempo; tuichave reheve, oho sa’i x-pe. 45° omoĩ porã mokõivéva (modelo ndaipóriva aire).' },
  { pattern: /punto mas alto|arriba de todo|en la cima|vy ?= ?0/, es: 'En el punto más alto deja de subir: vy = 0. Si el tiro es inclinado, el objeto no se queda quieto, porque sigue avanzando con vx = v0·cos θ. Si es vertical, derecho para arriba, ahí su velocidad es cero por un instante. En los dos casos la gravedad sigue actuando: la aceleración es g, hacia abajo.', gn: 'Punto yvatevévape ndojupivéima: vy = 0. Tiro inclinado ramo, objeto ndopytái: oho tenonde vx = v0·cos θ reheve. Vertical ramo, derecho yvate gotyo, upépe ivelocidad ha’e cero peteĩ instante. Mokõivévape gravedad ombotýnte: aceleración ha’e g, yvype gotyo.' },
  { pattern: /masa|peso|mas pesad[oa]|liviano|pesa mas/, es: 'La masa no aparece en ninguna fórmula del modelo ideal: una piedra y una pelota con la misma v0 y ángulo hacen la misma parábola (sin aire). La gravedad acelera igual a todos los cuerpos.', gn: 'Masa noĩri mba’eve fórmula-pe modelo ideal-pe: peteĩ ita ha peteĩ pelota, peteĩ v0 ha ángulo reheve, ojapo peteĩ parábola (ndaipóri aire). Gravedad omboguejy peteĩcha opaite mba’e.' },
  { pattern: /(?:duplic\w*|(?:el )?doble de) (?:la |su |el )?(?:velocidad|rapidez|v0)|(?:velocidad|rapidez|v0) (?:inicial )?(?:se |es el |fuera el |al )?(?:duplica|doble)|mokõi jey velocidad/, es: 'Si duplicás v0 (con el mismo ángulo, y si sale y llega al mismo nivel), el alcance y la altura se multiplican por 4, porque v0 está al cuadrado, y el tiempo de vuelo se duplica.', gn: 'Emomokõi ramo v0 (peteĩchagua ángulo reheve, ha osẽ ha og̃uahẽramo peteĩ nivel-pe), alcance ha altura oñembohetave 4 jey, v0 oĩgui al cuadrado, ha tiempo de vuelo mokõi jey.' },
  { pattern: /resistencia del aire|rozamiento|friccion|viento|vida real|realidad/, es: 'La app usa el modelo ideal: sin resistencia del aire. En la realidad el aire frena el objeto, la trayectoria deja de ser simétrica y el alcance es menor. El modelo ideal sirve para objetos pesados, lentos y trayectos cortos.', gn: 'App oipuru modelo ideal: ndaipóri resistencia del aire. Añetehápe aire ojoko objeto, trayectoria nosimétricavéima ha alcance michĩve. Modelo ideal ojepuru objeto pohýi, mbegue ha trayecto mbyky-pe.' },
  { pattern: /ejemplos? (?:de la )?vida|ejemplos? (?:reales|cotidianos)|donde se (?:usa|ve) (?:el )?(?:movimiento|tiro)|aplicaciones? (?:del|de la) (?:movimiento|fisica|tiro)|en la vida real/, es: 'Ejemplos: un tiro libre de fútbol, un lanzamiento al aro de básquet, el agua de una manguera, un dron que suelta un paquete, un clavadista, un chorro de fuente. En todos, x avanza parejo y y sube y baja por la gravedad.', gn: 'Techapyrã: tiro libre fútbol-pe, lanzamiento aro básquet-pe, y manguera-gui osẽva, dron omoñeñóva paquete, clavadista, fuente y. Opavavévape, x oho peteĩcha ha y ojupi ha oguejy gravedad rupi.' },
  { pattern: /que es (?:un )?proyectil|que es (?:el )?movimiento parabolico|mba'?e pa (?:ha'?e )?movimiento parabolico|definicion/, es: 'Un proyectil es un objeto lanzado que, después de salir, solo siente la gravedad. Su movimiento combina un MRU horizontal (vx constante) con un MRUV vertical (aceleración g hacia abajo): el resultado es una parábola.', gn: 'Proyectil ha’e objeto ojeitýva ha, osẽ rire, gravedad año oñandu. Imovimiento ombojoaju MRU horizontal (vx constante) ha MRUV vertical (aceleración g guýpe gotyo): osẽ peteĩ parábola.' },
  { pattern: /simetric|simetria|sube y baja igual/, es: 'Si sale y llega al mismo nivel, la trayectoria es simétrica: tarda lo mismo en subir que en bajar y llega con la misma rapidez con que salió (pero apuntando hacia abajo).', gn: 'Osẽ ha og̃uahẽ ramo peteĩ nivel-pe, trayectoria simétrica: ojupi ha oguejy peteĩ tiempo-pe ha og̃uahẽ upe rapidez osẽháicha (ha katu guýpe gotyo).' },
  { pattern: /\bunidad|m\/s o km|metros o|convertir|pasar de km/, es: 'Usá siempre metros (m), segundos (s) y metros por segundo (m/s). El ángulo va en grados (°), con la calculadora en DEG. Para pasar de km/h a m/s dividí por 3,6: 72 km/h = 20 m/s. Para pasar de m/s a km/h multiplicá por 3,6.', gn: 'Eipuru meme metro (m), segundo (s) ha metro por segundo (m/s). Ángulo oho grado-pe (°), calculadora DEG-pe. km/h guive m/s-pe ehasa hag̃ua emboja’o 3,6 rupi: 72 km/h = 20 m/s. m/s guive km/h-pe, emultiplica 3,6 rupi.' },
  { pattern: /error(?:es)? (?:comun|tipic|frecuent)|en que me equivoco|que no tengo que hacer|javy/, es: 'Errores típicos: 1) calculadora en RAD; 2) usar sen para vx (va cos); 3) olvidar que en el punto más alto vy = 0; 4) usar R = v0²·sen(2θ)/g cuando sale desde una altura; 5) mezclar km/h con m/s; 6) poner g positiva hacia arriba.', gn: 'Javy ojehujepíva: 1) calculadora RAD-pe; 2) eipuru sen vx-pe g̃uarã (oho cos); 3) nde resarái punto yvatevévape vy = 0; 4) eipuru R = v0²·sen(2θ)/g osẽ jave altura guive; 5) embojehe’a km/h m/s ndive; 6) emoĩ g positiva yvate gotyo.' },
  { pattern: /como estudi|prueba|examen|me va a tomar|repasar para/, es: 'Plan para la prueba: 1) repasá las 4 fórmulas (vx, v0y, Hmax, R); 2) resolvé 3 ejercicios con datos distintos; 3) practicá uno desde una altura; 4) revisá unidades y calculadora en DEG. Pedime "dame un ejercicio" y te tomo uno.', gn: 'Plan prueba-pe g̃uarã: 1) ehecha jey 4 fórmula (vx, v0y, Hmax, R); 2) eresolve 3 ejercicio dato iñambuéva reheve; 3) epractica peteĩ altura guive; 4) ehecha unidad ha calculadora DEG-pe. Ejerure chéve "eme’ẽ peteĩ ejercicio" ha ame’ẽta ndéve.' },
  { pattern: /\bsignos?\b|negativ|positiv|menos g\b/, es: 'Lo más común es tomar hacia arriba como positivo. Entonces la gravedad aparece restando: y = y0 + v0y·t − ½·g·t², con g = 9,8 m/s². Si vy te da negativa, el objeto ya está bajando.', gn: 'Ojepuruvéva ha’e yvate gotyo positivo. Upévare gravedad oñemboguejy: y = y0 + v0y·t − ½·g·t², g = 9,8 m/s² reheve. vy osẽramo negativa, objeto oguejýma.' },
  { pattern: /(?:por que|mba'?erepa) (?:es una |forma )?parabola|por que curva/, es: 'Porque x crece proporcional al tiempo (x = vx·t) mientras y tiene un término con t² por la gravedad. Si reemplazás t = x/vx en y, queda una ecuación cuadrática en x: y = x·tan θ − g·x²/(2·vx²). Eso es una parábola.', gn: 'x okakuaa tiempo ndive (x = vx·t) ha y oguereko t² gravedad rupi. Emoĩ ramo t = x/vx y-pe, opyta ecuación cuadrática x-pe: y = x·tan θ − g·x²/(2·vx²). Upéva ha’e parábola.' },
  { pattern: /\b30\b.*\b60\b|complementari|mismo alcance/, es: 'Con la misma velocidad inicial, dos ángulos que suman 90° (como 30° y 60°) llegan igual de lejos, porque sen(2·30°) = sen(2·60°). Vale si sale y llega al mismo nivel. El de 60° sube más y está más tiempo en el aire. Pedime "compará 30 y 60" para verlo.', gn: 'Peteĩchagua velocidad inicial reheve, mokõi ángulo ombojoapýva 90° (30° ha 60°) og̃uahẽ peteĩ distancia-pe, sen(2·30°) = sen(2·60°) rupi. Péva ovale osẽ ha og̃uahẽramo peteĩ nivel-pe. 60° ojupi yvateve ha opyta hetave tiempo yvytúpe. Ejerure chéve "embojoja 30 ha 60" rehecha hag̃ua.' },
];

export function faqAnswer(text, language) {
  const s = simplify(text);
  // Solo si habla de un tiro: «masa» o «rozamiento» en otra pregunta no van por acá.
  if (!esDeTiro(s) || leerMensaje(text).datos.some(q => q.dim && q.dim !== 'angulo')) return null;
  const entry = FAQ.find(item => item.pattern.test(s));
  return entry ? L(language, entry.es, entry.gn) : null;
}

/* ------------------------------------------------------------------ */
/* Widgets y respuesta offline completa                                 */
/* ------------------------------------------------------------------ */

/** Datos para dibujar: los del mensaje, los del problema recién resuelto o, si faltan, unos de ejemplo (y se dice cuáles). */
function paramsFrom(text, language, history, { sinAngulo = false } = {}) {
  const datos = datosDeTiro(text), falta = [];
  const previo = [...history].reverse().find(x => x?.role === 'tutor' || x?.role === 'assistant')?.widget;
  if (datos.v0 === undefined && datos.angle === undefined && previo?.params && !previo.lesson) return { params: { ...previo.params, ...datos }, nota: '', posible: true };
  if (datos.v0 === undefined) falta.push(L(language, 'velocidad 20 m/s', 'velocidad 20 m/s'));
  if (datos.angle === undefined && !sinAngulo) falta.push(L(language, 'ángulo 45°', 'ángulo 45°'));
  const params = { v0: round(datos.v0 ?? 20), angle: round(datos.angle ?? 45), g: round(datos.g ?? G_EARTH), h0: round(datos.h0 ?? 0) };
  const nota = falta.length ? L(language, ` Lo que no me dijiste lo puse de ejemplo: ${falta.join(' y ')}.`, ` Nderehechaukáiva amoĩ techapyrãramo: ${falta.join(' ha ')}.`) : '';
  return { params, nota, posible: params.v0 > 0 && params.v0 <= 1000 && params.angle >= 0 && params.angle < 90 && params.g > 0 && params.h0 >= 0 };
}
const NO_SE_DIBUJA = { es: 'Con esos datos no hay un tiro para dibujar: la velocidad tiene que ser mayor que cero, y el ángulo, entre 0° y 90°.', gn: 'Ko’ã dato reheve ndaipóri tiro jadibuja hag̃ua: velocidad tuichave va’erã cero-gui, ha ángulo 0° ha 90° mbytépe.' };

function metricsLine(params, language) {
  const launch = createLaunch(params.v0, params.angle, { gravity: params.g, y0: params.h0 });
  return L(language,
    `Con v0 = ${fmt(params.v0)} m/s, θ = ${fmt(params.angle)}° y g = ${fmt(params.g)} m/s²${params.h0 ? ` desde ${fmt(params.h0)} m` : ''}: alcance ${fmt(range(launch))} m, altura máxima ${fmt(maxHeight(launch))} m y vuelo de ${fmt(timeOfFlight(launch))} s.`,
    `v0 = ${fmt(params.v0)} m/s, θ = ${fmt(params.angle)}° ha g = ${fmt(params.g)} m/s² reheve${params.h0 ? ` ${fmt(params.h0)} m guive` : ''}: alcance ${fmt(range(launch))} m, altura máxima ${fmt(maxHeight(launch))} m ha vuelo ${fmt(timeOfFlight(launch))} s.`);
}

const HELP = {
  es: 'Puedo ayudarte con esto, también sin internet:\n\n• Resolver un problema paso a paso. Escribilo con sus datos: "una pelota sale a 20 m/s con 30°, ¿cuál es el alcance?". Compruebo la cuenta antes de mostrártela.\n• Revisar tu resultado: "me dio 35 m, ¿está bien?".\n• Explicarte una idea: "¿por qué me voy para adelante cuando frena el colectivo?".\n• Dibujar o simular un tiro: "graficá 15 m/s a 45°", "compará 30° y 60°".\n• Darte un ejercicio y corregirlo: "dame un ejercicio de MRU".\n\nSi me falta un dato o no estoy seguro, te lo digo.',
  gn: 'Ikatu roipytyvõ ko’ãvape, internet’ỹre avei:\n\n• Aresolve peteĩ problema paso a paso. Ehai umi dato reheve: "peteĩ pelota osẽ 20 m/s ha 30° reheve, ¿mboýpa alcance?". Ahecha jey cuenta ahechauka mboyve ndéve.\n• Ahecha nde resultado: "osẽ chéve 35 m, ¿oĩ porãpa?".\n• Amyesakã ndéve peteĩ idea: "¿mba’ére aho tenonde gotyo colectivo ofrena jave?".\n• Adibuja térã asimula peteĩ tiro: "embo’e chéve graficar 15 m/s ha 45°", "embojoja 30° ha 60°".\n• Ame’ẽ ndéve ejercicio ha acorregi: "eme’ẽ chéve peteĩ ejercicio MRU".\n\nOfaltáramo peteĩ dato térã ndaikuaaporãiramo, ha’éta ndéve.',
};

/**
 * Respuesta completa del chat sin internet: { message, widget } o null si no
 * es una consulta que estas herramientas sepan atender (entonces el tutor por
 * reglas busca en su base de conocimiento).
 */
export function offlineChatAnswer(text, history = [], language = 'gn-jopara') {
  const intent = detectIntent(text, history), s = simplify(text);
  // «Graficame la velocidad de un auto que frena» no es un tiro: no se dibuja otra cosa.
  if (['graph', 'simulate', '3d', 'compare'].includes(intent) && !esDeTiro(s) && (s.split(' ').length > 6 || /velocidad|aceler|tiempo|fuerza|energia|\bmru|\bauto|onda|circuito/.test(s))) return null;
  if (intent === 'practice' && !esDeTiro(s) && /(?:ejercicios?|problemas?) (?:de|sobre|del) (?!fisica|practica|hoy)/.test(s)) return null;
  const lang = language === 'es' ? 'es' : 'gn-jopara';
  if (intent === 'help') return { message: L(lang, HELP.es, HELP.gn), widget: null };
  if (intent === 'answer-practice') {
    const lastTutor = [...history].reverse().find(item => item?.role === 'tutor' || item?.role === 'assistant');
    const value = num((simplify(text).match(/[-+]?\d+(?:[.,]\d+)?/) ?? [])[0]);
    const verdict = checkPractice(lastTutor.widget, value);
    if (verdict) {
      const unit = lastTutor.widget.problem.unit;
      const notebook = cuadernoDePractica(lastTutor.widget, lang);
      return {
        message: verdict.correct
          ? L(lang, `¡Correcto! ${fmt(value)} ${unit} está bien (exacto: ${fmt(verdict.expected)} ${unit}). Acá tenés la resolución para comparar con tu cuaderno. ¿Otro? Escribí "dame otro ejercicio".`, `¡Iporã! ${fmt(value)} ${unit} oĩ porã (exacto: ${fmt(verdict.expected)} ${unit}). Ko’ápe oĩ resolución rembojoja hag̃ua nde cuaderno ndive. ¿Ambue? Ehai "eme’ẽ ambue ejercicio".`)
          : L(lang, `Todavía no: tu resultado (${fmt(value)} ${unit}) ${verdict.diff > 0 ? 'se pasa' : 'se queda corto'}. Revisá la resolución paso a paso y fijate en qué paso cambia tu cuenta.`, `Ndaha’éi gueteri: nde resultado (${fmt(value)} ${unit}) ${verdict.diff > 0 ? 'ohasa' : 'nog̃uahẽi'}. Ehecha resolución paso a paso ha ehecha moõ paso-pe iñambue nde cuenta.`),
        widget: notebook,
      };
    }
  }
  if (intent === 'formulas') {
    return { message: L(lang, 'Estas son las fórmulas del movimiento parabólico (modelo sin aire). Tocá una para preguntarme cómo se usa.', 'Ko’ãva hína movimiento parabólico fórmula-kuéra (modelo ndaipóriva aire). Epoko peteĩre eporandu hag̃ua mba’éichapa ojepuru.'), widget: { type: 'formulas' } };
  }
  if (intent === 'practice') {
    const widget = makePractice(lang);
    return { message: L(lang, 'Te preparé un ejercicio 👇 Resolvelo en tu cuaderno y escribí tu resultado en la tarjeta o acá en el chat. Acepto hasta ±5 % de diferencia por redondeo.', 'Ambosako’i ndéve peteĩ ejercicio 👇 Eresolve nde cuaderno-pe ha ehai nde resultado tarjeta-pe térã ko’ápe chat-pe. Ahecha porã ±5 % peve diferencia redondeo rupi.'), widget };
  }
  if (intent === 'compare') {
    const l = leerMensaje(text), sinUnidad = l.datos.filter(q => !q.dim && !q.ruido);
    const angles = [...l.de('G'), ...sinUnidad].map(q => q.valor).filter(value => value > 0 && value < 90);
    const { params, nota, posible } = paramsFrom(text, lang, history, { sinAngulo: true });
    if (!posible) return { message: L(lang, NO_SE_DIBUJA.es, NO_SE_DIBUJA.gn), widget: null };
    const pair = angles.length >= 2 ? angles.slice(0, 2).sort((x, y) => x - y) : [30, 60];
    const [a, b] = pair.map(angle => createLaunch(params.v0, angle, { gravity: params.g, y0: params.h0 }));
    return {
      message: L(lang,
        `Comparación con v0 = ${fmt(params.v0)} m/s:\n• ${fmt(pair[0])}° → alcance ${fmt(range(a))} m, altura ${fmt(maxHeight(a))} m, vuelo ${fmt(timeOfFlight(a))} s.\n• ${fmt(pair[1])}° → alcance ${fmt(range(b))} m, altura ${fmt(maxHeight(b))} m, vuelo ${fmt(timeOfFlight(b))} s.\n\n${Math.abs(pair[0] + pair[1] - 90) < 0.01 && !params.h0 ? 'Suman 90°: por eso llegan igual de lejos.' : range(a) > range(b) ? `Llega más lejos ${fmt(pair[0])}°.` : `Llega más lejos ${fmt(pair[1])}°.`} Miralo en el gráfico (también en 3D).${nota}`,
        `Ñembojoja v0 = ${fmt(params.v0)} m/s reheve:\n• ${fmt(pair[0])}° → alcance ${fmt(range(a))} m, altura ${fmt(maxHeight(a))} m, vuelo ${fmt(timeOfFlight(a))} s.\n• ${fmt(pair[1])}° → alcance ${fmt(range(b))} m, altura ${fmt(maxHeight(b))} m, vuelo ${fmt(timeOfFlight(b))} s.\n\n${Math.abs(pair[0] + pair[1] - 90) < 0.01 && !params.h0 ? 'Ombojoapy 90°: upévare og̃uahẽ peteĩ distancia-pe.' : range(a) > range(b) ? `Og̃uahẽ mombyryve ${fmt(pair[0])}°.` : `Og̃uahẽ mombyryve ${fmt(pair[1])}°.`} Ehecha gráfico-pe (3D-pe avei).${nota}`),
      widget: { type: 'compare', params, angles: pair },
    };
  }
  if (intent === 'graph') {
    const { params, nota, posible } = paramsFrom(text, lang, history);
    if (!posible) return { message: L(lang, NO_SE_DIBUJA.es, NO_SE_DIBUJA.gn), widget: null };
    return {
      message: L(lang,
        `Vamos a dibujar la parábola como en el cuaderno, paso a paso:\n1) Dibujá los ejes: x (distancia, m) e y (altura, m).\n2) Armá la tabla de valores con x = vx·t e y = h0 + v0y·t − ½·g·t².\n3) Marcá cada punto (x, y).\n4) Uní los puntos con una curva suave (no con rectas).\n5) Señalá la altura máxima y el alcance.\n\n${metricsLine(params, 'es')}${nota} Tocá "Siguiente paso" para ver cómo se arma.`,
        `Jahai parábola cuaderno-pe ojapoháicha, paso a paso:\n1) Ehai eje-kuéra: x (distancia, m) ha y (altura, m).\n2) Ejapo tabla de valores x = vx·t ha y = h0 + v0y·t − ½·g·t² reheve.\n3) Emoĩ káda punto (x, y).\n4) Embojoaju punto-kuéra peteĩ curva suave reheve (ndaha’éi recta).\n5) Ehechauka altura máxima ha alcance.\n\n${metricsLine(params, 'gn')}${nota} Epoko "Paso oúva" rehecha hag̃ua mba’éichapa oñemoĩ.`),
      widget: { type: 'graph', params },
    };
  }
  if (intent === 'simulate' || intent === '3d') {
    const { params, nota, posible } = paramsFrom(text, lang, history);
    if (!posible) return { message: L(lang, NO_SE_DIBUJA.es, NO_SE_DIBUJA.gn), widget: null };
    const scenario = /basquet|aro|canasta/.test(simplify(text)) ? 'basketball' : /pared|muro|valla|barrera/.test(simplify(text)) ? 'wall' : 'dron';
    return {
      message: L(lang, `Acá tenés la simulación. ${metricsLine(params, 'es')}${nota} Podés verla en 2D o en 3D, repetirla y abrirla en el Laboratorio PyFis para cambiar los datos.`, `Ko’ápe oĩ simulación. ${metricsLine(params, 'gn')}${nota} Ikatu rehecha 2D térã 3D-pe, rehechajey ha reipe’a Laboratorio PyFis-pe remoambue hag̃ua dato.`),
      widget: { type: 'simulation', params, scenario, view: intent === '3d' ? '3d' : '2d' },
    };
  }
  if (intent === 'notebook') {
    const lesson = lessonNotebook(text, lang);
    return {
      message: L(lang, `Te lo explico como una clase en el cuaderno: ${lesson.title.toLowerCase()}. Seguí los pasos de a uno y copialos. Cuando termines, pedime "dame un ejercicio" para practicarlo.`, `Amyesakã ndéve clase cuaderno-pe ojapoháicha: ${lesson.title.toLowerCase()}. Ehai paso peteĩteĩ. Remohu’ã vove, ejerure chéve "eme’ẽ peteĩ ejercicio" repractica hag̃ua.`),
      widget: lesson,
    };
  }
  const faq = faqAnswer(text, lang);
  // Salió por parecido de palabras: es material revisado, pero puede no ser justo lo que preguntó.
  if (faq) return { message: faq, widget: null, seguro: false };
  return null;
}

/** Datos del lanzamiento de un widget (para abrirlo en el laboratorio). */
export function widgetLaunch(widget) {
  const p = widget?.params ?? {};
  return { v0: p.v0 ?? 20, angle: p.angle ?? 45, g: p.g ?? G_EARTH, h0: p.h0 ?? 0 };
}
