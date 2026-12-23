// Movimiento en línea recta: MRU, encuentro y alcance, tramos, tren y puente,
// MRUV (acelerar y frenar) y movimiento vertical (soltar, lanzar hacia arriba o
// hacia abajo). Cada función mira la lectura y contesta una de estas cosas:
// null (no es lo mío), falta (qué dato falta), imposible/duda, o el cuaderno.
import { preguntaPorUnaParte } from './senales.js';
import { lugarAlto } from './implicitos.js';
import { Cuaderno, G, duda, falta, imposible, simular, ver } from './nucleo.js';

export const REPOSO_FINAL = /(?:hasta|queda\w*|llega\w*|volver|vuelve) (?:a |al |en |quedar en |estar en |llegar al |el )*reposo/;
export const REPOSO = /\breposo\b|(?:parte|arranca|sale|empieza|comienza|estaba|esta|estando|desde) (?:de |del |desde )?(?:estar )?(?:parad[oa]|detenid[oa]|quiet[oa]|cero)\b|(?:inicialmente|que esta|estaba) (?:parad[oa]|detenid[oa]|quiet[oa])|velocidad inicial (?:es |de )?(?:cero|nula)|\b(?:arranca|arranco|parte|sale|despega) con (?:una )?aceleracion\b|\b(?:arranca|arranco|despega|empieza|comienza)(?: (?:y|a) (?:se mueve|moverse|va|avanza|andar))? con A\d|semaforo (?:se pone|da|cambia|esta)(?: \w+){0,2} verde|se encuentra (?:parad|detenid|quiet)[oa]|\b(?:detenid|parad|quiet)[oa]s?\b(?=[^.;?]{0,60}?\b(?:acelera|arranca|arranco|sale|salio|parte|avanza|empieza a|comienza a|se pone en)\b)/;
export const FRENA = /\bfren\w*|\bdesaceler\w*|\bdetien\w*|\bdeten(?!id)\w*|\b(?:qued\w+|termin\w+|acab\w+|hasta estar) (?:\w+ )?detenid[oa]|disminuy\w* (?:su |la )?velocidad|reduc\w* (?:su |la )?velocidad|pierde velocidad|\b(?:velocidad|rapidez)(?: \w+){0,5} (?:disminuy\w+|se redu\w+)|\bparar\w*\b|hasta que para\b|\bse para\b/;
export const HASTA_PARAR = /(?:hasta|para|en|al|antes de|y|que) (?:que )?(?:\w+ )?(?:se )?(?:deten\w+|detien\w+|parar(?:se)?\b|para\b(?=\s*(?:$|[.,;:?!)]|en\b|a los\b|despues\b|por completo\b|del todo\b|sol[oa]\b|y\b))|frenar? (?:por completo|del todo|totalmente)|quedar(?:se)? (?:quiet|parad)\w+)|se (?:detiene|detuvo|para)\b|\b(?:tard\w+|demor\w+) en (?:fren|par|deten)ar?(?:se)?\b|(?:queda|quedo|termina|termino|acaba|acabo) (?:quiet|parad|detenid|muert|clavad)\w+|\b(?:lo|la|los|las) (?:detiene|detuvo|para|paro|frena|freno) en\b|\b(?:a|hasta) (?:cero|0)\b(?! ?°)|detenerse|detenerlo|pararse|\bpara (?:por completo|del todo)|distancia de frenado|tiempo de frenado/;
// «Frena en 4 s», «frena en 50 m»: lo que tarda o recorre hasta detenerse.
export const FRENA_EN = /\bfren(?:a|an|o|ó|aron|ando|ar|as)\b(?: \w+){0,3}? en(?: (?:solo|solamente|apenas|unos|un|una distancia de|un tiempo de|total|menos de|casi)){0,2} [TL]\d/;
const ACELERA = /\bacelera(?!cion)\w*|\bpasa de V\d+ a V\d+|\baumenta\w* (?:su |la )?velocidad|velocidad (?:aumenta|crece)|gana velocidad/;
export const CONSTANTE = /(?:velocidad|rapidez|marcha|ritmo|paso) (?:\w+ )?constante|movimiento (?:rectilineo )?uniforme(?!mente)|\bmru\b|velocidad uniforme|siempre a la misma velocidad|sin cambiar (?:de|la|su) velocidad/;
const VERTICAL = /\b(?:cae|caen|cayo|caer|caera|cayendo|caida)\b|\bsuelt\w*|\bsolt\w*|deja\w* caer|dej(?:o|amos|e|en) caer|hacia arriba|para arriba|hacia abajo|para abajo|vertical\w*|se (?:le )?(?:resbala|desprende|desprendio|escapa)|tiro vertical|lleg\w+ al (?:suelo|piso|agua)|toca\w* (?:el )?suelo|altura maxima|(?:se|me) tir\w+ (?:de|desde|al?)\b|salta/;
const ARRIBA = /hacia arriba|para arriba|verticalmente(?! hacia abajo)|tiro vertical|lanza\w* vertical(?!mente hacia abajo)|salta\b|altura maxima|punto mas alto/;
const ABAJO = /hacia abajo|para abajo/;
const LANZA = /\b(?:lanz\w+|arroj\w+|tir[ao]\w*|dispar\w+|pate\w+|avent\w+|impuls\w+)\b/;
const SUELTA = /\bsuelt\w*|\bsolt\w*|dej\w* caer|\bcae\b|\bcaen\b|\bcayo\b|\bcaer\b|\bcayendo\b|caida libre|se (?:le )?(?:resbala|desprende|desprendio|escapa)|velocidad inicial (?:nula|cero)|\btir(?:o|a|aron|ar)\b(?: \w+){0,4} desde\b|\b(?:se|me) tir\w+ (?:de|desde|al?)\b/;
const NO_CINEMATICA = /fuerza|empuj|arrastr|rozamiento|friccion|polea|energia|trabajo|potencia|resorte|presion|piston|embolo|palanca|torque|momento de|equilibr|plano inclinado|rampa|angulo|circular|circunferencia|vueltas|una vuelta(?! (?:a|al|de) (?:la |una |el )?(?:pista|circuito|cancha|manzana|plaza))|gira\b|radio\b|diametro|sonido|eco\b|trueno|\bondas?\b|frecuencia|refrac/;

const soloDe = (l, letras) => l.datos.every(q => letras.includes(q.letra));
const pideAlgo = (l, re) => l.pide.some(p => re.test(p.que));
const g_ = l => {
  const q = l.de('A').find(x => /(?:\bg|gravedad)(?: \w+){0,3}\s*(?:=|:|de|es|es de)?\s*$/.test(l.antes(x)));
  if (q) return { g: q.si, q };
  if (l.planeta) return { g: l.planeta.g, planeta: l.planeta };
  return { g: G };
};
/** Anota g en el cuaderno, diciendo de dónde sale. */
export function ponerG(c, l, sim = 'g') {
  const { g, q, planeta } = g_(l);
  if (q) c.dato(sim, q, 'm/s²');
  else c.fija(sim, g, 'm/s²', planeta ? [`en ${planeta.es}`, `${planeta.gn}-pe`] : ['en la Tierra', 'Yvy-pe']);
  return g;
}
export const gravedadDe = g_;
/** «¿A qué hora…?»: la última hora que dice el enunciado más lo que tarda. Sin hora de salida no contesta esa parte. */
function ponerHora(c, l, segundos, es, gn) {
  const base = l.horas?.at(-1);
  if (base === undefined || !l.pide.some(p => p.que === 'hora')) return;
  const min = base + segundos / 60, m = Math.round(min), justo = Math.abs(min - m) < 0.02;
  const hora = `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`, otroDia = m >= 1440;
  c.cualitativo = [`${es} ${justo ? 'a' : 'cerca de'} las ${hora}${otroDia ? ' del día siguiente' : ''}.`, `${gn} ${justo ? 'a' : 'cerca de'} las ${hora}${otroDia ? ', ambue árape' : ''}.`];
  c.responde = 1;
}
// «El sonido viaja a V0. ¿Cuánto tarda en recorrer L1?» es un movimiento como cualquier otro, si nadie tiene que oírlo.
const HAY_QUE_OIR = /\b(?:ecos?|truenos?|relampagos?|rayos?|escuch\w+|oye|oyen|oir|oyo|ruidos?|grit\w+|golpe\w*|ondas?|frecuencia|explo\w+|estampido|dispar\w+)\b/;
const sinSonido = s => (HAY_QUE_OIR.test(s) ? s : s.replace(/\bsonido\b/g, 'movil'));
const masaDeMas = (c, l) => { for (const q of l.de('M')) c.sobraDato(q, 'La masa no cambia nada en este problema.', 'Masa nomoambuéi mba’eve ko problema-pe.'); };

/* ---------- Relaciones del MRUV ---------- */

// Para cada incógnita: [datos que hacen falta, fórmula]. En orden de preferencia.
const TABLA = {
  v: [[['v_{0}', 'a', 't'], 'v_{0} + a · t'], [['v_{0}', 'a', 'd'], '√(v_{0}² + 2 · a · d)'], [['v_{0}', 'd', 't'], '2 · d / t − v_{0}'], [['a', 't', 'd'], 'd / t + ½ · a · t']],
  'v_{0}': [[['v', 'a', 't'], 'v − a · t'], [['v', 'a', 'd'], '√(v² − 2 · a · d)'], [['v', 'd', 't'], '2 · d / t − v'], [['a', 't', 'd'], 'd / t − ½ · a · t']],
  a: [[['v_{0}', 'v', 't'], '(v − v_{0}) / t'], [['v_{0}', 'v', 'd'], '(v² − v_{0}²) / (2 · d)'], [['v_{0}', 't', 'd'], '2 · (d − v_{0} · t) / t²'], [['v', 't', 'd'], '2 · (v · t − d) / t²']],
  t: [[['v_{0}', 'v', 'a'], '(v − v_{0}) / a'], [['v_{0}', 'v', 'd'], '2 · d / (v_{0} + v)']],
  d: [[['v_{0}', 'a', 't'], 'v_{0} · t + ½ · a · t²'], [['v_{0}', 'v', 'a'], '(v² − v_{0}²) / (2 · a)'], [['v_{0}', 'v', 't'], '(v_{0} + v) · t / 2'], [['v', 'a', 't'], 'v · t − ½ · a · t²']],
};
const UNIDAD = { v: 'm/s', 'v_{0}': 'm/s', a: 'm/s²', t: 's', d: 'm' };

/** Halla `sim` con los datos del cuaderno (encadena un paso si hace falta). */
export function hallar(c, sim, visto = new Set()) {
  if (c.tiene(sim)) return c.v[sim];
  const directa = TABLA[sim].find(([usa]) => c.tiene(...usa));
  if (directa) return c.paso(sim, directa[1], UNIDAD[sim]);
  if (visto.has(sim)) return NaN;
  for (const [usa] of TABLA[sim]) {
    const faltan = usa.filter(x => !c.tiene(x));
    if (faltan.length !== 1 || visto.has(faltan[0])) continue;
    if (!TABLA[faltan[0]].some(([u]) => c.tiene(...u))) continue;
    hallar(c, faltan[0], new Set([...visto, sim]));
    if (c.mal) return NaN;
    return hallar(c, sim, new Set([...visto, sim]));
  }
  return NaN;
}

/** Comprueba el movimiento sumando de a tramitos y con la velocidad promedio. */
function comprobarMovimiento(c) {
  const w = { ...c.v };
  for (const s of ['t', 'v', 'd']) if (!Number.isFinite(w[s])) {
    const f = { t: x => (x.a ? (x.v - x['v_{0}']) / x.a : x.d / x['v_{0}']), v: x => x['v_{0}'] + x.a * x.t, d: x => x['v_{0}'] * x.t + x.a * x.t * x.t / 2 }[s];
    w[s] = f(w);
  }
  if (![w.t, w.v, w.d, w.a, w['v_{0}']].every(Number.isFinite)) { c.mal ??= 'no se pudo comprobar el movimiento'; return; }
  const sim = simular(w['v_{0}'], w.a, w.t);
  c.prueba('sumando el camino de a tramos cortitos', 'ambojoapy rupi tape michĩmi', sim.x, w.d, 1e-6);
  c.prueba('la velocidad al final coincide', 'velocidad ipahápe ojojoguaite', sim.v, w.v, 1e-6);
}

/* ---------- Velocidades: ¿inicial o final? ---------- */

const FINAL_ANTES = /(?:velocidad final|\bvf|\bv final|hasta(?: \w+){0,3}|alcanz\w+(?: \w+){0,4}|lleg\w+ (?:a )?(?:tener |alcanzar )?(?:una |la )?(?:velocidad )?(?:final )?(?:de )?|adquier\w+(?: \w+){0,3}|logr\w+(?: \w+){0,3}|termin\w+(?: \w+){0,3}|acab\w+(?: \w+){0,3}|(?:aument|disminuy|reduc|baj|sub|cambi|aceler(?!acion))\w*(?: \w+){0,4} a|pas(?:a|e|an|en) a(?: \w+){0,2}|qued\w+ (?:con|a|en)(?: \w+){0,3}|(?:su|la) velocidad (?:es|sera|era|fue) (?:de )?|tiene (?:una velocidad de )?|(?:suelo|piso|agua) (?:con|a)(?: \w+){0,4}|lleva (?:una velocidad de )?)\s*$/;
const INICIAL_ANTES = /(?:velocidad inicial(?: \w+)?|\bv0|\bvo|\bvi|(?:iba|va|van|viaj\w+|venia|viene|circul\w+|march\w+|mueve|movia|llevaba|corri\w+|corre|and\w+|parte|parti\w+|arranc\w+|sale|sali\w+|empez\w+|empiez\w+|comienz\w+|entr\w+|pasa|lanz\w+|arroj\w+|tir\w+|dispar\w+|pate\w+|inici\w+|desplaz\w+)(?: \w+){0,6}|inicialmente(?: \w+){0,3}|\bde|\bdesde)\s*$/;

// «Un auto que tiene una velocidad de 20 m/s acelera…»: es la que trae. «A los 5 s
// tiene una velocidad de 20 m/s»: es la que alcanzó.
const TIENE = /(?:\b(?:su|la|cuya) (?:velocidad|rapidez) (?:es|era|fue) (?:de )?|\b(?:tiene|tenia|lleva|llevaba|trae|traia|posee|quedo|queda)(?: con)?(?: una)?(?: (?:velocidad|rapidez))?(?: de)? )\s*$/;
const YA_PASO = /\b(?:al cabo de|despues de|luego de|a los|al final|al llegar|tras|hasta)\b/, CAMBIA = /\b(?:acelera(?!cion)|fren|desaceler|aumenta|disminuy|reduc)\w*/;

/** Reparte una o dos velocidades. null si no queda claro cuál es cuál. */
export function velocidades(l, vs) {
  if (!vs.length) return {};
  if (vs.length === 1) {
    const a = l.antes(vs[0]).replace(/^.*[.;?]/, ''), d = l.despues(vs[0]);
    const final = FINAL_ANTES.test(a) || /^\s*(?:al (?:final|cabo|llegar)|de velocidad final|como velocidad final)/.test(d);
    const inicial = INICIAL_ANTES.test(a) || /^\s*(?:de velocidad inicial|al (?:principio|comienzo|inicio))/.test(d);
    if (/velocidad inicial(?: \w+)?\s*$/.test(a) || /\b(?:v0|vo|vi)\s*=?\s*$/.test(a)) return { inicial: vs[0] };
    if (TIENE.test(a) && !YA_PASO.test(a) && !REPOSO.test(l.s) && (CAMBIA.test(l.s.slice(l.s.indexOf(vs[0].marca))) || FRENA.test(l.s))) return { inicial: vs[0] };
    if (final && !(/(?:\bva|\biba|viaj\w+|circul\w+) (?:a|con)(?: \w+){0,3}\s*$/.test(a))) return { final: vs[0] };
    return inicial || !final ? { inicial: vs[0], seguro: inicial } : { final: vs[0] };
  }
  if (vs.length !== 2) return null;
  const [p, q] = vs;
  const entre = l.s.slice(l.s.indexOf(p.marca) + p.marca.length, l.s.indexOf(q.marca));
  if (/^\s*(?:a|hasta|y luego a|hasta llegar a|hasta alcanzar(?: los)?|->|-)\s*$/.test(entre)) return { inicial: p, final: q };
  const aP = l.antes(p), aQ = l.antes(q).slice(-60);
  if (/velocidad inicial(?: \w+){0,3}\s*$|\bv0\s*=?\s*$|\bvi\s*=?\s*$/.test(aQ) || /velocidad final(?: \w+){0,3}\s*$|\bvf\s*=?\s*$/.test(aP)) return { inicial: q, final: p };
  if (FINAL_ANTES.test(aQ) || /hasta|alcanz|lleg|aument|dismin|reduc|pasa a|final|\ba\s*$/.test(entre)) return FINAL_ANTES.test(aP) && !INICIAL_ANTES.test(aP) && INICIAL_ANTES.test(aQ) ? { inicial: q, final: p } : { inicial: p, final: q };
  return null;
}

/* ---------- MRU ---------- */

/** Quién va adelante, si el enunciado lo dice: { v } con su velocidad, o null si no hay cómo saberlo. */
const NO_ANDA = /^(?:ventaja|velocidad|rapidez|mism[oa]s?|camino|sentido|direccion|ruta|lugar|punto|segundos?|metros?|horas?|minutos?|kilometros?|final|calle|cancha|casa|pista|tiempo|distancia|recta|linea|de|que|cual|instante|momento|rio|carretera|avenida|vecin[oa]|barrio|ciudad|pueblo)$/;
function vaAdelante(l, vs, t, demora) {
  const de = q => l.s.indexOf(q.marca), otro = q => vs.find(x => x !== q);
  const suyo = lado => vs.find(q => q.marca === new RegExp(`\\b(?:el|la|los|las) de ${lado}\\b(?:(?! de (?:adelante|atras))[^.;])*?\\b(V\\d+)`).exec(l.s)?.[1]);
  if (suyo('adelante') || suyo('atras')) return suyo('adelante') ?? otro(suyo('atras'));
  // Con artículo («un galgo») o nombre propio delante de un verbo («Luis la sigue»).
  const nombres = [...l.s.matchAll(/\b(?:un|una|el|la|al|del|otr[oa]|su|mi) (?:de )?([a-z]{3,})|(?:^|[.;,] |\by )([a-z]{3,})(?= (?:la |lo |le |les )?(?:camin|corr|va\b|iba\b|anda|sal[eií]|viaj|manej|pedale|march|avanz|part|sigue|persig|lleva))/g)].map(m => Object.assign(m, { 1: m[1] ?? m[2] })).filter(m => !NO_ANDA.test(m[1])).map(m => ({ n: m[1], i: m.index + m[0].length - m[1].length }));
  const antesDe = i => nombres.filter(x => x.i < i).at(-1)?.n, duenos = vs.map(q => antesDe(de(q)));
  if (t && demora) {
    // «A sale a V0 y, T después, sale B a V1»: el que sale después viene de atrás.
    const i = l.s.indexOf(t.marca), cola = l.despues(t, 40), sigue = vs.find(q => de(q) > i && !/[.;?]/.test(l.s.slice(i, de(q)).replace(/^\S+ /, '')));
    if (/^ (?:despues|mas tarde|luego) (?:de|que)\b/.test(cola)) return sigue ?? null;
    if (/^ (?:despues|mas tarde|luego)\b/.test(cola)) return sigue ? otro(sigue) : otro(vs.filter(q => de(q) < i).at(-1) ?? vs[1]) ?? null;
    if (/^ antes\b/.test(cola)) return sigue ?? null;
  }
  let frente = null, detras = null;
  const pone = (re, quien, donde) => { for (const m of l.s.matchAll(re)) { const n = donde === 'antes' ? antesDe(m.index) : m[1]; if (!n || NO_ANDA.test(n)) continue; if (quien === 'frente') frente ??= n; else detras ??= n; } };
  pone(/\bdetras del? (?:un |una |el |la |su |otr[oa] )?([a-z]{3,})/g, 'frente'); pone(/\b(?:persig|perseg|alcan[zc])\w* (?:a |al )(?:un |una |el |la |su |otr[oa] )?(?:de )?([a-z]{3,})/g, 'frente');
  pone(/\b(?:ya )?(?:le|les) (?:lleva|llevaba|saca|sacaba|gana)\b/g, 'frente', 'antes'); pone(/\b(?:huye|huia|huyendo|escapa|escapaba|se escapa|va adelante|va delante)\b/g, 'frente', 'antes');
  pone(/\bL\d+ (?:mas )?(?:adelante|delante)\b(?! del?\b)/g, 'frente', 'antes'); pone(/\b(?:adelante|delante) del? (?:un |una |el |la |su |otr[oa] )?([a-z]{3,})/g, 'detras');
  pone(/\b(?:lo|la|los|las) (?:persig|perseg|sigue|corre)\w* (?:un|una|el|la|su|otr[oa]) ([a-z]{3,})/g, 'detras'); pone(/\b(?:lo|la|los|las) (?:persig|perseg|sigue|corre)\w*(?! (?:un|una|el|la|su|otr[oa])\b)/g, 'detras', 'antes'); pone(/\b(?:L\d+ )?(?:mas )?(?:detras|atras)\b(?! del?\b)/g, 'detras', 'antes'); pone(/\b(?:persig|perseg)\w* (?:a|al)\b/g, 'detras', 'antes');
  if (frente && frente === detras) return null;
  const f = duenos.filter(n => n === frente).length === 1 ? vs[duenos.indexOf(frente)] : null, a = duenos.filter(n => n === detras).length === 1 ? vs[duenos.indexOf(detras)] : null;
  return f && a && f === a ? null : f ?? (a ? otro(a) : null);
}

export function encuentro(l) {
  const vs = l.de('V');
  const dosMoviles = /al encuentro|se (?:van a )?(?:encuentran|encontraran|encontrar|cruzan|cruzaran|cruzar|acercan)|sentidos? (?:opuestos?|contrarios?)|direccion(?:es)? (?:opuestas?|contrarias?)|uno hacia el otro|en contra|se alejan|mismo sentido|misma direccion|persig\w+|\b(?:lo|la|los|las|le) alcanza\w*|alcanza (?:a la|al|a el)|alcanzarl[oa]|alcanz\w+ al (?:primero|otro|ladron|ciclista|camion|colectivo|auto|bus)|ventaja|se separan|que distancia (?:los|las) separa|\balcanzar a\b|\bsale(?: \w+){0,2} (?:detras|atras)\b/.test(l.s);
  if (vs.length !== 2 || !dosMoviles) return null;
  if (!soloDe(l, 'VTLM') || FRENA.test(l.s) || ACELERA.test(l.s) || NO_CINEMATICA.test(l.s)) return null;
  const c = new Cuaderno(l, 'mru', ['encuentro', 'encuentro']);
  c.contadores = true;
  const opuestos = /al encuentro|sentidos? (?:opuestos?|contrarios?)|direccion(?:es)? (?:opuestas?|contrarias?)|uno hacia el otro|se cruzan|se cruzaran|se acercan|en contra/.test(l.s);
  const mismo = /mismo sentido|misma direccion|persig\w+|alcanz\w+|ventaja/.test(l.s);
  const [d] = l.de('L'), ts = l.de('T');
  if (l.de('L').length > 1 || ts.length > 1) return duda('mru', 'hay más de una distancia o de un tiempo y no sé cuál va con cada uno', 'oĩ hetave distancia térã tiempo ha ndaikuaái mava mba’e');
  const v1 = c.dato('v_{1}', vs[0], 'm/s'), v2 = c.dato('v_{2}', vs[1], 'm/s');
  masaDeMas(c, l);
  const [t] = ts;
  const demora = t && (/^\s*(?:despues|mas tarde|luego|antes|de (?:ventaja|demora|retraso))/.test(l.despues(t, 30)) || /(?:ventaja|demora|retraso)(?: \w+){0,2}\s*$/.test(l.antes(t, 30))
    // «A las 6 sale uno. A las 7 sale el otro» se lee «… en 60 minutos sale el otro».
    || (/(?:^|[.,;]) ?en $/.test(l.antes(t, 12)) && /^ (?:sale|parte|arranca|salio|partio|arranco)\b/.test(l.despues(t, 20))));
  const salenJuntos = /mismo (?:lugar|punto|sitio)|juntos|desde (?:la|el) mism/.test(l.s);
  const pideD = pideAlgo(l, /^(?:distancia|alcance|altura)$/), pideT = pideAlgo(l, /^(?:tiempo|hora)$/);
  if (opuestos && mismo && !/alcanz/.test(l.s)) return duda('mru', 'no me queda claro si van en el mismo sentido o en sentidos opuestos', 'nahesakãi chéve oho oñondivépa térã ojovái');
  if (opuestos) {
    if (d && !demora) {
      const D = c.dato('d', d, 'm');
      if (t) return duda('mru', 'me das la distancia y también el tiempo', 'reme’ẽ distancia ha tiempo avei');
      const T = c.paso('t', 'd / (v_{1} + v_{2})', 's', { porque: ['Van uno hacia el otro: las velocidades se suman.', 'Oho ojovái: velocidad-kuéra ojejoapy.'] });
      if (pideT || !pideD) c.resultado('t', 't', 's');
      ponerHora(c, l, T, 'Se encuentran', 'Ojotopa');
      if (pideD) { c.paso('x_{1}', 'v_{1} · t', 'm'); c.resultado('x_{1}', ['la distancia desde donde salió el primero', 'distancia osẽ haguégui peteĩha'], 'm'); }
      c.prueba('lo que recorre cada uno suma la distancia total', 'oguatáva káda peteĩ ombojoapýramo ome’ẽ distancia', v1 * T + v2 * T, D);
      return c;
    }
    if (t && !demora && !d) {
      c.dato('t', t, 's');
      c.paso('d', '(v_{1} + v_{2}) · t', 'm', { porque: ['Se mueven en sentidos opuestos: las velocidades se suman.', 'Oho ojovái: velocidad-kuéra ojejoapy.'] });
      c.resultado('d', ['la distancia entre los dos', 'distancia mokõivéva apytépe'], 'm');
      c.prueba('sumando lo que recorre cada uno', 'ombojoapývo oguatáva káda peteĩ', c.v.d, v1 * c.v.t + v2 * c.v.t);
      return c;
    }
    if (d && demora) {
      // Uno sale más tarde: mientras tanto el otro ya avanzó.
      const D = c.dato('d', d, 'm'), tv = c.dato('t_{v}', t, 's', { nota: ['lo que demora en salir el otro', 'ambue odemoráva osẽ hag̃ua'] });
      // «El primero sale 1 h después»: ahí el que esperó es el primero. («Sale de la primera a V1 y, 1 h después…», no.)
      const p = /\bel primero\b(?!.*V\d)(?!.*\b(?:segund|otr)[oa]\b)/.test(l.antes(t, 60)) || /^\W*(?:despues|mas tarde|luego) (?:sale|parte|arranca) el primero\b/.test(l.despues(t, 45)) ? 2 : 1;
      c.paso('x_{0}', `v_{${p}} · t_{v}`, 'm', { porque: ['Lo que ya recorrió el que salió antes.', 'Oguatámava osẽ ypýva.'] });
      if (c.v['x_{0}'] >= D) return null;
      const T = c.paso('t', '(d − x_{0}) / (v_{1} + v_{2})', 's', { porque: ['Van uno hacia el otro: las velocidades se suman.', 'Oho ojovái: velocidad-kuéra ojejoapy.'] });
      // «¿Cuánto después de que salió el primero?»: se cuenta también lo que esperó el otro.
      const desdePrimero = /(?:salida|sali\w+|sal\w+|parti\w+|arranc\w+)(?: \w+){0,2} primer[oa]?\b/.test(l.pide.map(q => q.cola).join(' '));
      if ((pideT || !pideD) && desdePrimero) { c.paso('t_{1}', 't + t_{v}', 's', { porque: ['El primero ya llevaba ese tiempo andando.', 'Peteĩha oguatáma kuri upe tiempo.'] }); c.resultado('t_{1}', ['el tiempo desde que salió el primero', 'tiempo osẽ guive peteĩha'], 's'); }
      else if (pideT || !pideD) c.resultado('t', ['el tiempo desde que sale el segundo', 'tiempo osẽ guive mokõiha'], 's');
      ponerHora(c, l, T, 'Se encuentran', 'Ojotopa');
      if (pideD) { c.paso(`x_{${p}}`, `v_{${p}} · (t + t_{v})`, 'm'); c.resultado(`x_{${p}}`, ['la distancia desde donde salió el primero', 'distancia osẽ haguégui peteĩha'], 'm'); }
      c.prueba('lo que recorre cada uno suma la distancia total', 'oguatáva káda peteĩ ombojoapýramo ome’ẽ distancia', (p === 1 ? v1 : v2) * (T + tv) + (p === 1 ? v2 : v1) * T, D);
      return c;
    }
    return falta('mru', ['la distancia que los separa', 'distancia oĩva ijapytepekuéra']);
  }
  if (!mismo) return duda('mru', 'no me dijiste si van en el mismo sentido o en sentidos opuestos', 'nderejéi oho oñondivépa térã ojovái');
  // «intenta alcanzar a otro que va a V1»: V1 es el de adelante. «lo persigue a V1»: V1 es el de atrás.
  const persigue = /\b(?:alcanz\w*|persig\w*|perseg\w*|sigue)(?<objeto> a (?:un[oa]?|otr[oa]|la|el|su)\b| al\b)?[^.;?]*?\b(?<v>V\d+)/.exec(l.s)?.groups;
  const adelante = vaAdelante(l, vs, t, demora) ?? (persigue && (persigue.objeto ? l.dato(persigue.v) : vs.find(q => q.marca !== persigue.v)));
  if (adelante && v1 !== v2 && adelante.si >= Math.max(v1, v2)) return imposible('mru', 'el de adelante va más rápido: el que lo persigue no lo alcanza nunca', 'oĩva tenonde oho pya’eve: omuñáva araka’eve ndohupytýi');
  if (v1 === v2) return imposible('mru', 'van a la misma velocidad: el de atrás nunca alcanza al de adelante', 'oho peteĩ velocidad-pe: oúva tapykuégui araka’eve ndohupytýi');
  const rapido = v1 > v2 ? 'v_{1}' : 'v_{2}', lento = v1 > v2 ? 'v_{2}' : 'v_{1}';
  if (t && demora && !d) {
    c.dato('t_{v}', t, 's', { nota: ['ventaja', 'ventaja'] });
    // El que salió antes tiene que ser el más lento; si no, no lo alcanza nunca.
    c.paso('d', `${lento} · t_{v}`, 'm', { porque: ['Lo que ya recorrió el que salió antes.', 'Oguatámava osẽ ypýva.'] });
  } else if (d) c.dato('d', d, 'm', { nota: ['ventaja', 'ventaja'] });
  else if (t && salenJuntos) {
    c.dato('t', t, 's');
    c.paso('d', `(${rapido} − ${lento}) · t`, 'm'); c.resultado('d', ['la distancia entre los dos', 'distancia mokõivéva apytépe'], 'm');
    c.prueba('restando lo que recorre cada uno', 'oguatáva káda peteĩ ojeipe’a', c.v.d, c.v[rapido] * c.v.t - c.v[lento] * c.v.t);
    return c;
  } else return falta('mru', ['qué ventaja lleva el de adelante (distancia o tiempo)', 'mba’e ventaja oguereko oĩva tenonde (distancia térã tiempo)']);
  const T = c.paso('t', `d / (${rapido} − ${lento})`, 's', { porque: ['Van en el mismo sentido: importa cuánto más rápido va uno que el otro.', 'Oho peteĩ gotyo: velocidad-kuéra ojeipe’a.'] });
  if (pideT || !pideD) c.resultado('t', ['el tiempo hasta alcanzarlo', 'tiempo ohupyty peve'], 's');
  ponerHora(c, l, T, 'Lo alcanza', 'Ohupyty');
  if (pideD) { c.paso('x', `${rapido} · t`, 'm'); c.resultado('x', ['la distancia que recorre el que persigue', 'distancia oguatáva omuñáva'], 'm'); }
  c.prueba('en ese instante están en el mismo lugar', 'upe jave oĩ peteĩ hendápe', c.v[rapido] * T, c.v.d + c.v[lento] * T);
  c.supone('El tiempo se cuenta desde que sale el que persigue.', 'Tiempo ojeipapa osẽ guive omuñáva.');
  if (!(t && demora)) c.supuestos.pop();
  if (!adelante) c.supone('El más rápido es el que viene de atrás. Si fuera al revés, no lo alcanzaría nunca.', 'Ipya’evéva hína oúva tapykuégui. Nahániriramo, araka’eve ndohupytýi.');
  return c;
}

export function trenYPuente(l) {
  if (!/\b(?:tren|convoy|camion|colectivo|bus|omnibus|trailer)\b/.test(l.s) || !/\b(?:puente|tunel)\b/.test(l.s) || !/cruz\w+|atraves\w+|pasa\w*|salir|recorre/.test(l.s) || !soloDe(l, 'VTLM')) return null;
  const ls = l.de('L'), [v] = l.de('V'), [t] = l.de('T');
  if (!ls.length || ls.length > 2 || l.de('V').length > 1 || l.de('T').length > 1 || VERTICAL.test(l.s.replace(/llega\w* al suelo/, ''))) return null;
  const delTren = ls.find(q => /(?:tren|convoy|camion|colectivo|bus|omnibus|trailer)(?: \w+){0,3} (?:de|mide|con) (?:largo |longitud )?(?:de )?$|(?:largo|longitud) (?:del|de un|del mismo) (?:tren|camion|convoy|colectivo) (?:es )?(?:de )?$/.test(l.antes(q)));
  const delPuente = ls.find(q => q !== delTren && /(?:puente|tunel)(?: \w+){0,3} (?:de|mide|con|tiene) (?:largo |longitud )?(?:de )?$|(?:puente|tunel)(?: \w+)? $/.test(l.antes(q)));
  if (ls.length === 1 && delTren && v && t && l.pide.every(p => /^(?:distancia|longitud)$/.test(p.que))) {
    const k = new Cuaderno(l, 'mru', ['tren y puente', 'tren ha puente']);
    k.dato('L_{tren}', delTren, 'm'); k.dato('v', v, 'm/s'); k.dato('t', t, 's');
    k.paso('d', 'v · t', 'm', { porque: ['Lo que avanza el tren desde que entra hasta que sale del todo.', 'Tren oguatáva oike guive osẽmba peve.'] });
    k.paso('L_{puente}', 'd − L_{tren}', 'm', { porque: ['Ese camino es el puente más el largo del tren.', 'Upe tape ha’e puente ha tren puku.'] });
    if (k.v['L_{puente}'] <= 0) return imposible('mru', 'en ese tiempo el tren no llega a cruzar ni su propio largo', 'upe tiempo-pe tren ndohasái ni ipuku');
    k.resultado('L_{puente}', ['el largo del puente', 'puente puku'], 'm');
    k.prueba('con ese puente tarda lo mismo', 'upe puente reheve otarda peteĩcha', (k.v['L_{puente}'] + delTren.si) / v.si, t.si);
    return k;
  }
  if (ls.length === 1) {
    if (delTren && l.pide.every(p => /^(?:distancia|longitud)$/.test(p.que))) return v && !t ? falta('mru', ['el tiempo', 'tiempo']) : t && !v ? falta('mru', ['la velocidad', 'velocidad']) : null;
    return delTren ? falta('mru', ['el largo del puente', 'puente puku']) : delPuente ? falta('mru', ['el largo del tren', 'tren puku']) : falta('mru', ['el largo del puente y el del tren', 'puente ha tren puku']);
  }
  if (!delTren || !delPuente) return duda('mru', 'no distingo cuál es el largo del tren y cuál el del puente', 'ndaikuaái máva tren puku ha máva puente puku');
  const c = new Cuaderno(l, 'mru', ['tren y puente', 'tren ha puente']);
  const a = c.dato('L_{tren}', delTren, 'm'), b = c.dato('L_{puente}', delPuente, 'm');
  masaDeMas(c, l);
  c.paso('d', 'L_{tren} + L_{puente}', 'm', { porque: ['Para cruzar del todo, el tren recorre el puente más su propio largo.', 'Ohasapaite hag̃ua, tren oguata puente ha ipuku avei.'] });
  if (v && !t) { c.dato('v', v, 'm/s'); c.paso('t', 'd / v', 's'); c.resultado('t', 't', 's'); }
  else if (t && !v) { c.dato('t', t, 's'); c.paso('v', 'd / t', 'm/s'); c.resultado('v', 'v', 'm/s'); }
  else return falta('mru', ['la velocidad del tren o el tiempo que tarda', 'tren velocidad térã tiempo']);
  c.prueba('la distancia vuelve a dar el puente más el tren', 'distancia ome’ẽ jey puente ha tren', c.v.v * c.v.t, a + b);
  return c;
}

/** Dos o más tramos: distancia total y velocidad media. */
export function tramos(l) {
  if (preguntaPorUnaParte(l)) return null;
  const vs = l.de('V'), ts = l.de('T'), ls = l.de('L');
  if (!soloDe(l, 'VTLM') || vs.length + ts.length + ls.length < 4 || VERTICAL.test(l.s) || NO_CINEMATICA.test(l.s) || ACELERA.test(l.s) || FRENA.test(l.s)) return null;
  if (!/luego|despues|y (?:finalmente|enseguida|mas tarde)|segund[oa]|primer|tramo|mitad|media|promedio|por ultimo|siguiente|\by\b/.test(l.s)) return null;
  // Se arman pares en el orden en que aparecen: cada tramo tiene dos de {v, t, d}.
  const pausa = ts.filter(q => /\b(?:para|paro|se detiene|se detuvo|descans\w+|parada|espera|espero|pausa)(?: \w+){0,3} $/.test(l.antes(q)));
  const orden = l.datos.filter(q => 'VTL'.includes(q.letra) && !pausa.includes(q));
  if (orden.length % 2 || pausa.length > 1) return null;
  const pares = [];
  for (let i = 0; i < orden.length; i += 2) {
    const [a, b] = [orden[i], orden[i + 1]];
    if (a.letra === b.letra) return duda('mru', 'no pude separar bien los tramos', 'ndaikatúi amboja’o porã umi tramo');
    pares.push({ [a.letra]: a, [b.letra]: b });
  }
  const c = new Cuaderno(l, 'mru', ['varios tramos', 'heta tramo']);
  c.contadores = true;
  masaDeMas(c, l);
  const sumaD = [], sumaT = [];
  pares.forEach((p, k) => {
    const i = k + 1;
    if (p.V) c.dato(`v_{${i}}`, p.V, 'm/s'); if (p.T) c.dato(`t_{${i}}`, p.T, 's'); if (p.L) c.dato(`d_{${i}}`, p.L, 'm');
    if (!p.L) c.paso(`d_{${i}}`, `v_{${i}} · t_{${i}}`, 'm');
    if (!p.T) c.paso(`t_{${i}}`, `d_{${i}} / v_{${i}}`, 's');
    sumaD.push(`d_{${i}}`); sumaT.push(`t_{${i}}`);
  });
  const pideV = pideAlgo(l, /^velocidad/), pideD = pideAlgo(l, /^distancia$/), pideT = pideAlgo(l, /^tiempo$/);
  if (!pideV && !pideD && !pideT) return null;
  if (pausa.length) {
    if (/sin contar|en movimiento|sin la parada|descontando/.test(l.s)) c.sobraDato(pausa[0], 'Pedís sin contar la parada.', 'Rejerure pyta’ỹre.');
    else { c.dato('t_{p}', pausa[0], 's', { nota: ['parado', 'opyta aja'] }); sumaT.push('t_{p}'); c.nota('La parada también cuenta en el tiempo total.', 'Opyta aja avei oike tiempo total-pe.'); }
    c.maneja.add('pausa');
  }
  c.paso('d', sumaD.join(' + '), 'm');
  if (pideV || pideT) c.paso('t', sumaT.join(' + '), 's');
  if (pideD) c.resultado('d', ['la distancia total', 'distancia total'], 'm');
  if (pideT) c.resultado('t', ['el tiempo total', 'tiempo total'], 's');
  if (pideV) {
    c.paso('v_{m}', 'd / t', 'm/s', { porque: ['La velocidad media es el camino total dividido el tiempo total, no el promedio de las velocidades.', 'Velocidad media ha’e tape paha oñemboja’óva tiempo paha rehe, ndaha’éi promedio.'] });
    c.resultado('v_{m}', 'v-media', 'm/s');
  }
  const D = pares.reduce((s, p, k) => s + (p.L ? p.L.si : c.v[`v_{${k + 1}}`] * c.v[`t_{${k + 1}}`]), 0);
  if (/\botros? [LT]\d|\botras? [LT]\d|\botro tramo/.test(l.s) || !/\botr[oa]s?\b/.test(l.s)) c.maneja.add('otro');
  c.prueba('la suma de los tramos', 'umi tramo ojejoapyvo', c.v.d, D);
  if (pideV) c.prueba('a esa velocidad media se recorre lo mismo en el mismo tiempo', 'upe velocidad media-pe ojeguata peteĩcha', c.v['v_{m}'] * c.v.t, D);
  return c;
}

export function mru(l) {
  const vs = l.de('V'), ts = l.de('T'), ls = l.de('L');
  if (!soloDe(l, 'VTLM') || vs.length > 1 || ts.length > 1 || ls.length > 1) return null;
  if (!l.pide.length || NO_CINEMATICA.test(sinSonido(l.s)) || VERTICAL.test(l.s) || REPOSO.test(l.s) || FRACCION.test(l.s)) return null;
  // Un tren que cruza un puente recorre también su propio largo.
  if (/\b(?:tren|convoy)\b/.test(l.s) && /\b(?:puente|tunel)\b/.test(l.s)) return null;
  const constante = CONSTANTE.test(l.s);
  if (!constante && (ACELERA.test(l.s) || FRENA.test(l.s) || /velocidad (?:inicial|final)/.test(l.s) || pideAlgo(l, /^(?:aceleracion|velocidad-(?:inicial|final))$/))) return null;
  const hora = pideAlgo(l, /^hora$/);
  if (!hora && !pideAlgo(l, /^(?:velocidad|velocidad-media|tiempo|distancia)$/)) return null;
  if (hora && !l.horas?.length) return vs.length && ls.length ? falta('mru', ['a qué hora sale', 'mba’e hora-pe osẽ']) : null;
  const n = vs.length + ts.length + ls.length;
  if (n === 0) return null;
  if (/ida y vuelta|va y vuelve|ida y la vuelta/.test(l.s)) return duda('mru', 'es de ida y vuelta: decime la distancia total que recorre', 'oho ha ou jey: ere chéve distancia total');
  const c = new Cuaderno(l, 'mru', null);
  masaDeMas(c, l);
  if (n < 2) return falta('mru', ...[[vs, 'la velocidad', 'velocidad'], [ts, 'el tiempo', 'tiempo'], [ls, 'la distancia', 'distancia']].filter(([x, es]) => !x.length && !l.pide.some(p => es.includes(p.que.split('-')[0]))).map(([, es, gn]) => [es, gn]));
  if (vs[0]) c.dato('v', vs[0], 'm/s'); if (ts[0]) c.dato('t', ts[0], 's'); if (ls[0]) c.dato('d', ls[0], 'm');
  if (n === 3 && Math.abs(vs[0].si * ts[0].si - ls[0].si) > 0.02 * ls[0].si) return duda('mru', 'los datos no cierran entre sí para un movimiento a velocidad constante', 'umi dato nojojái ojupe velocidad constante-pe g̃uarã');
  if (ts[0]?.si === 0 || vs[0]?.si === 0) return imposible('mru', 'con ese dato en cero no hay movimiento que calcular', 'upe dato cero ramo ndaipóri mba’e ojekalkulava’erã');
  for (const p of l.pide) {
    if (/^velocidad/.test(p.que)) { if (!c.tiene('v')) c.paso('v', 'd / t', 'm/s'); c.resultado('v', p.que === 'velocidad-media' ? 'v-media' : 'v', 'm/s'); }
    else if (p.que === 'tiempo') { if (!c.tiene('t')) c.paso('t', 'd / v', 's'); c.resultado('t', 't', 's'); }
    else if (p.que === 'hora') { if (c.tiene('t')) return null; c.paso('t', 'd / v', 's'); c.resultado('t', ['lo que tarda', 'mboy tiempopa otarda'], 's'); ponerHora(c, l, c.v.t, 'Llega', 'Og̃uahẽ'); }
    else if (p.que === 'distancia') { if (!c.tiene('d')) c.paso('d', 'v · t', 'm'); c.resultado('d', 'd', 'm'); }
    else return null;
  }
  const w = { v: c.v.v ?? c.v.d / c.v.t, t: c.v.t ?? c.v.d / c.v.v, d: c.v.d ?? c.v.v * c.v.t };
  c.prueba('sumando el camino de a tramos cortitos', 'ambojoapy rupi tape michĩmi', simular(w.v, 0, w.t).x, w.d);
  return c;
}

/* ---------- MRUV ---------- */

const FRACCION = /(?:reduc|disminuy|baj|cambi|aument)\w*(?: su| la)? (?:velocidad|rapidez) (?:a|hasta) (?:(?:la|una|el|un) )?(mitad|tercera parte|cuarta parte|quinta parte|tercio|cuarto|quinto|doble|triple)|\b(duplic|triplic)\w*(?: su| la)? (?:velocidad|rapidez)/;
const CUANTO_QUEDA = { mitad: [1 / 2, 'la mitad', 'mbyte'], 'tercera parte': [1 / 3, 'la tercera parte', 'mbohapyha parte'], tercio: [1 / 3, 'un tercio', 'mbohapyha parte'], 'cuarta parte': [1 / 4, 'la cuarta parte', 'irundyha parte'], cuarto: [1 / 4, 'un cuarto', 'irundyha parte'], 'quinta parte': [1 / 5, 'la quinta parte', 'poha parte'], quinto: [1 / 5, 'un quinto', 'poha parte'], doble: [2, 'el doble', 'doble'], triple: [3, 'el triple', 'triple'], duplic: [2, 'el doble', 'doble'], triplic: [3, 'el triple', 'triple'] };

/** Uno va parejo y otro parte del reposo acelerando: ¿cuándo lo alcanza? */
export function persecucion(l) {
  const [v] = l.de('V'), [a] = l.de('A'), [d] = l.de('L');
  if (l.de('V').length !== 1 || l.de('A').length !== 1 || l.de('L').length > 1 || !soloDe(l, 'VAL') || !/\balcan[zc]\w+/.test(l.s) || !REPOSO.test(l.s) || FRENA.test(l.s) || VERTICAL.test(l.s) || !(a.si > 0)) return null;
  if (!l.pide.length || !l.pide.every(p => /^(?:tiempo|distancia|velocidad|velocidad-final)$/.test(p.que)) || !/\b(?:auto|moto|camion|colectivo|bus|tren|ciclista|bici\w*|policia|patrull\w+|otro|otra|ladron|corredor\w*|vehiculo|movil)\b[^?]*\b(?:auto|moto|camion|colectivo|bus|tren|ciclista|bici\w*|policia|patrull\w+|otro|otra|ladron|corredor\w*|vehiculo|movil)\b/.test(l.s)) return null;
  if (d && !/ventaja|adelante|delante/.test(`${l.antes(d, 60)} ${l.despues(d, 40)}`)) return null;
  const c = new Cuaderno(l, 'mruv', ['uno alcanza al otro', 'peteĩ ohupyty ambuépe']);
  c.contadores = true;
  for (const s of ['otro', 'cada', 'desfase']) c.maneja.add(s);
  c.dato('v', v, 'm/s', { nota: ['el que va siempre igual', 'ohóva peteĩcha'] }); c.dato('a', a, 'm/s²', { nota: ['el que parte del reposo', 'osẽva reposo-gui'] });
  if (d) c.dato('D', d, 'm', { nota: ['ventaja', 'ventaja'] });
  c.paso('t', d ? '(v + √(v² + 2 · a · D)) / a' : '2 · v / a', 's', { porque: [`Lo alcanza cuando los dos están en el mismo lugar: ½ · a · t² = v · t${d ? ' + D' : ''}.`, `Ohupyty mokõive oĩ jave peteĩ hendápe: ½ · a · t² = v · t${d ? ' + D' : ''}.`] });
  for (const p of l.pide) {
    if (p.que === 'tiempo') c.resultado('t', ['el tiempo hasta alcanzarlo', 'tiempo ohupyty peve'], 's');
    else if (p.que === 'distancia') { c.paso('x', '½ · a · t²', 'm'); c.resultado('x', ['lo que recorre el que acelera', 'oguatáva oaceleráva'], 'm'); }
    else { c.paso('v_{f}', 'a · t', 'm/s'); c.resultado('v_{f}', ['la velocidad del que acelera al alcanzarlo', 'oaceleráva velocidad ohupyty jave'], 'm/s'); }
  }
  c.prueba('en ese instante están en el mismo lugar', 'upe jave oĩ peteĩ hendápe', simular(0, a.si, c.v.t).x, v.si * c.v.t + (d?.si ?? 0), 1e-6);
  return c;
}

// «Aumenta su velocidad un 50 %»: la final sale de la inicial.
const EN_PORCIENTO = /\b(aument|sub|crec|increment|reduc|disminuy|baj|pierd|perd)\w*(?: \w+){0,4}? (?:en |un |el )*R\d+/;

export function mruv(l) {
  const [porciento] = l.de('R'), cambio = l.de('R').length === 1 ? EN_PORCIENTO.exec(l.s) : null;
  if (!soloDe(l, cambio ? 'VTLAMR' : 'VTLAM') || !l.pide.length || VERTICAL.test(l.s.replace(/llega\w* al suelo|toca\w* (?:el )?suelo/, '')) || NO_CINEMATICA.test(l.s)) return null;
  if (!l.pide.every(p => /^(?:velocidad(?:-inicial|-final|-media)?|aceleracion|tiempo|distancia)$/.test(p.que))) return null;
  const frena = FRENA.test(l.s), acelera = ACELERA.test(l.s) || l.de('A').length > 0;
  const reposoFinal = REPOSO_FINAL.test(l.s), reposo = REPOSO.test(l.s.replace(REPOSO_FINAL, ' '));
  if (!frena && !acelera && !reposo && !cambio && !FRACCION.test(l.s) && !pideAlgo(l, /^(?:aceleracion|velocidad-(?:inicial|final))$/)) return null;
  const vs = l.de('V'), ts = l.de('T'), ls = l.de('L'), as = l.de('A');
  if (vs.length > 2 || ts.length > 1 || ls.length > 1 || as.length > 1) return duda('mruv', 'hay varios datos de la misma clase y no estoy seguro de cuál va en cada parte', 'oĩ heta dato peteĩchagua ha ndaikuaaporãi mava oho káda hendápe');
  if (frena && acelera && ACELERA.test(l.s) && !/desaceler/.test(l.s)) return duda('mruv', 'el enunciado tiene una parte en que acelera y otra en que frena: pasame una por vez', 'enunciado oguereko oacelera ha ofrena: eme’ẽ chéve peteĩ teĩ');
  if (/(?:tiempo|distancia) de reaccion|reacciona/.test(l.s)) return duda('mruv', 'hay un tiempo de reacción antes de frenar: calculá por separado ese tramo a velocidad constante', 'oĩ tiempo de reacción ofrena mboyve: ekalkula aparte upe tramo');
  if (l.contadores.length || /\b(?:dos|ambos) (?:autos|moviles|trenes|ciclistas|motos)/.test(l.s) || persecucion(l)?.resultados) return null;
  const rol = velocidades(l, vs);
  if (!rol) return duda('mruv', 'no distingo cuál es la velocidad inicial y cuál la final', 'ndaikuaái máva velocidad inicial ha máva final');
  const c = new Cuaderno(l, 'mruv', null);
  masaDeMas(c, l);
  // «Frena a 4 m/s². ¿Qué distancia necesita?»: la que necesita para detenerse.
  const necesita = frena && as.length === 1 && vs.length === 1 && !ts.length && !ls.length && l.pide.length === 1 && l.pide[0].que === 'distancia' && /\b(?:necesita|precisa|requiere|hace falta)\b/.test(`${l.pide[0].antes.slice(-20)} ${l.pide[0].cola}`);
  const parar = HASTA_PARAR.test(l.s) || reposoFinal || necesita;
  // «Llega a 15 m/s y se detiene»: si termina quieto, esa velocidad es la que traía.
  if (parar && frena && vs.length === 1 && rol.final && !rol.inicial) { rol.inicial = rol.final; rol.final = null; }
  // «¿Qué velocidad tenía antes de acelerar?»: la velocidad que se da es la final.
  const quiereV0 = pideAlgo(l, /^velocidad-inicial$/) || l.pide.some(p => p.que === 'velocidad' && /\b(?:inicial|iba|venia|tenia antes|al (?:principio|comienzo)|antes de (?:empezar a )?(?:frenar|acelerar)|llevaba|entro)\b/.test(`${p.cola} ${p.antes.slice(-20)}`));
  if (quiereV0 && vs.length === 1 && rol.inicial && !/velocidad inicial(?: \w+)?\s*$/.test(l.antes(vs[0]))) { rol.final = rol.inicial; rol.inicial = null; }
  // Un árbol a 60 m no es lo que recorre al frenar: es lo que tiene libre.
  const obstaculo = ls[0] && /\b(?:ve|hay|aparece|divisa|advierte|observa|cruza|encuentra|obstaculo|arbol|vaca|perro|pared|barrera|semaforo|pozo|nino|persona)\b[^.?]*\ba (?:unos )?$/.test(l.antes(ls[0], 70)) ? ls[0] : null;
  if (obstaculo) {
    if (!(rol.inicial && as[0] && frena) || ts.length || rol.final || l.pide.length !== 1 || l.pide[0].que !== 'distancia') return null;
    c.dato('v_{0}', rol.inicial, 'm/s'); c.dato('a', as[0], 'm/s²', { signo: as[0].si < 0 ? 1 : -1, nota: ['frena: va en contra del movimiento', 'ofrena: oho movimiento rovái'] }); c.fija('v', 0, 'm/s', ['se detiene', 'opyta']);
    const libre = c.dato('D', obstaculo, 'm', { nota: ['lo que tiene libre adelante', 'oguerekóva henonderã'] });
    hallar(c, 'd');
    const delObstaculo = /\b(?:del|de la|de el|antes)\b|falta/.test(l.pide[0].cola);
    if (!delObstaculo) c.resultado('d', ['lo que recorre hasta detenerse', 'oguatáva opyta peve'], 'm');
    else if (c.v.d > libre) return imposible('mruv', `necesita ${ver(c.v.d)} m para detenerse y tiene ${ver(libre)} m: no alcanza a frenar`, `oikotevẽ ${ver(c.v.d)} m opyta hag̃ua ha oguereko ${ver(libre)} m: ndohupytýi ofrena`);
    else { c.paso('x', 'D − d', 'm', { porque: ['Lo que tenía libre menos lo que usó para frenar.', 'Oguerekóva henonderã oñemboguejy oipuruva’ekue ofrena hag̃ua.'] }); c.resultado('x', ['lo que le queda libre', 'opytáva chupe'], 'm'); }
    if (!delObstaculo) c.sobraDato(obstaculo, 'Esa distancia sirve para saber si llega a frenar a tiempo.', 'Upe distancia oipytyvõ jaikuaa hag̃ua ohupytýpa ofrena.');
    c.prueba('sumando el camino de a tramos cortitos', 'ambojoapy rupi tape michĩmi', simular(c.v['v_{0}'], c.v.a, -c.v['v_{0}'] / c.v.a).x, c.v.d);
    return c;
  }
  if (rol.inicial) c.dato('v_{0}', rol.inicial, 'm/s');
  else if (reposo) c.fija('v_{0}', 0, 'm/s', ['parte del reposo', 'osẽ reposo-gui']);
  const parte = !rol.final && rol.inicial ? FRACCION.exec(l.s) : null;
  if (cambio) {
    if (!rol.inicial || rol.final || parte) return null;
    const sube = /^(?:aument|sub|crec|increment)/.test(cambio[1]), k = sube ? 1 + porciento.si : 1 - porciento.si;
    if (k < 0) return imposible('mruv', 'no puede perder más del 100 % de su velocidad', 'ndaikatúi operde 100 %-gui hetave ivelocidad');
    c.usar(porciento); c.relacion = true; c.maneja.add('comparar');
    c.fija('v', rol.inicial.si * k, 'm/s', [`la inicial ${sube ? 'más' : 'menos'} el ${porciento.valor} %`, `velocidad inicial ${sube ? 'ha' : 'ỹre'} ${porciento.valor} %`]);
  } else if (rol.final) c.dato('v', rol.final, 'm/s');
  else if (parte) { const [k, es, gn] = CUANTO_QUEDA[parte.slice(1).find(Boolean)]; c.fija('v', rol.inicial.si * k, 'm/s', [`${es} de la inicial`, `velocidad inicial ${gn}`]); c.maneja.add('parte'); c.maneja.add('comparar'); if (!/\bsi (?:se |su |la )?(?:\w+ )?(?:duplic|triplic)/.test(l.s)) c.maneja.add('hipotesis'); c.relacion = true; }
  else if (parar && frena) { c.fija('v', 0, 'm/s', ['se detiene', 'opyta']); if (necesita) c.supone('Es la distancia que necesita para detenerse del todo.', 'Ha’e distancia oikotevẽva opytaite hag̃ua.'); }
  else if (FRENA_EN.test(l.s) && rol.inicial && !as[0] && !pideAlgo(l, /^velocidad/)) {
    c.fija('v', 0, 'm/s', ['se detiene', 'opyta']);
    c.supone('tomo «frena en…» como lo que tarda o recorre hasta que se detiene. Si al final todavía se mueve, decime con qué velocidad.', '«ofrena…» he’ise chéve oho opyta peve. Omýi gueteriramo ipahápe, ere chéve mba’e velocidad-pe.');
  }
  if (rol.inicial && reposo && !rol.final) {
    // «parte del reposo y … 20 m/s»: la velocidad que se da es la final.
    if (rol.seguro && !/alcanz|lleg|hasta/.test(l.s)) return duda('mruv', 'decís que parte del reposo y también le das una velocidad de salida', 'ere osẽ reposo-gui ha reme’ẽ avei velocidad');
    delete c.v['v_{0}']; c.datos = c.datos.filter(x => x.sim !== 'v_{0}');
    c.fija('v_{0}', 0, 'm/s', ['parte del reposo', 'osẽ reposo-gui']); c.dato('v', rol.inicial, 'm/s');
  }
  if (as[0]) {
    // «Acelera de 30 a 10 m/s, con 2 m/s²»: si la velocidad baja, esa aceleración va en contra.
    const negativa = as[0].si < 0, baja = frena || negativa || Boolean(rol.inicial && rol.final && rol.final.si < rol.inicial.si);
    c.dato('a', as[0], 'm/s²', { signo: baja && !negativa ? -1 : 1, nota: baja ? ['frena: va en contra del movimiento', 'ofrena: oho movimiento rovái'] : null });
    if (baja && rol.final && rol.inicial && rol.final.si > rol.inicial.si) return imposible('mruv', 'decís que frena, pero la velocidad final es mayor que la inicial', 'ere ofrenaha, ha katu velocidad final tuichave inicial-gui');
  }
  if (ts[0]) c.dato('t', ts[0], 's');
  if (ls[0]) c.dato('d', ls[0], 'm');
  if (ts[0]?.si === 0) return imposible('mruv', 'en 0 segundos no puede cambiar la velocidad', '0 segundo-pe ndaikatúi oñemoambue velocidad');
  if ((ts[0]?.si ?? 1) < 0) return imposible('mruv', 'el tiempo no puede ser negativo', 'tiempo ndaikatúi ha’e negativo');
  // Pide la aceleración o la distancia de una frenada: «hasta parar» ya puso v = 0.
  const conocidas = ['v_{0}', 'v', 'a', 't', 'd'].filter(x => c.tiene(x));
  // «en los T siguientes», «los siguientes L»: cuentan desde ese momento.
  if (!/ultim|primer|segundo (?:T|L|tramo)|mitad|medio|restante|\b(?:tercer|cuarto|quinto|sexto) (?:T|L|segundo|metro)/.test(l.s)) c.maneja.add('parte');
  // La pista «mínima» para detenerse es justo la distancia de frenado.
  if (parar && frena && /como minimo|minim\w+/.test(l.s)) c.maneja.add('extremo');
  if (conocidas.length < 3) {
    const lista = [];
    if (!c.tiene('v_{0}') && !quiereV0) lista.push(['con qué velocidad empieza (o si parte del reposo)', 'mba’e velocidad-pe oñepyrũ (térã osẽpa reposo-gui)']);
    if (!c.tiene('v') && (quiereV0 || !pideAlgo(l, /^velocidad(?:-final)?$/))) lista.push(frena ? ['la velocidad final (o si se detiene)', 'velocidad final (térã opytápa)'] : ['la velocidad final', 'velocidad final']);
    if (!c.tiene('a') && !pideAlgo(l, /^aceleracion$/)) lista.push(['la aceleración', 'aceleración']);
    if (!c.tiene('t') && !pideAlgo(l, /^tiempo$/)) lista.push(['el tiempo', 'tiempo']);
    if (!c.tiene('d') && !pideAlgo(l, /^distancia$/)) lista.push(['la distancia', 'distancia']);
    return { ...falta('mruv', ...lista), alguna: 3 - conocidas.length };
  }
  // Frenando con tiempo de sobra: se detuvo antes y ya no se mueve.
  if (c.tiene('v_{0}', 'a', 't') && c.v.a < 0 && !c.tiene('v') && !c.tiene('d')) {
    const parada = c.v['v_{0}'] / -c.v.a;
    if (c.v.t > parada * (1 + 1e-9)) {
      c.paso('t_{p}', 'v_{0} / (0 − a)', 's', { formula: 't_{p} = v_{0} / |a|', porque: ['Tiempo que tarda en detenerse.', 'Tiempo opyta peve.'] });
      c.nota(`A los ${ver(parada)} s ya se detuvo: a los ${ver(c.v.t)} s sigue quieto.`, `${ver(parada)} s-pe opytáma: ${ver(c.v.t)} s-pe opyta gueteri.`);
      for (const p of l.pide) {
        if (/^velocidad/.test(p.que)) { c.v.v = 0; c.resultado('v', 'v-final', 'm/s', 0); }
        else if (p.que === 'distancia') { c.paso('d', 'v_{0}² / (2 · (0 − a))', 'm', { formula: 'd = v_{0}² / (2 · |a|)' }); c.resultado('d', 'd', 'm'); }
        else if (p.que === 'tiempo') c.resultado('t_{p}', ['el tiempo hasta detenerse', 'tiempo opyta peve'], 's');
        else return null;
      }
      c.prueba('sumando el camino de a tramos cortitos', 'ambojoapy rupi tape michĩmi', simular(c.v['v_{0}'], c.v.a, parada).x, c.v['v_{0}'] ** 2 / (2 * -c.v.a));
      return c;
    }
  }
  if (c.tiene('v_{0}', 'a', 'd') && !c.tiene('v') && c.v['v_{0}'] ** 2 + 2 * c.v.a * c.v.d < -1e-9) {
    const dMax = c.v['v_{0}'] ** 2 / (-2 * c.v.a);
    return imposible('mruv', `con esa frenada se detiene a los ${ver(dMax)} m: no llega a recorrer ${ver(c.v.d)} m`, `upéicha ofrenárõ opyta ${ver(dMax)} m-pe: nog̃uahẽi ${ver(c.v.d)} m-pe`);
  }
  if (conocidas.length > 3) {
    // Datos de más: tienen que cerrar entre sí.
    const w = c.v; const v0 = w['v_{0}'];
    const choca = [[['v_{0}', 'a', 't', 'v'], () => v0 + w.a * w.t - w.v, () => Math.max(Math.abs(w.v), Math.abs(v0), 1)], [['v_{0}', 'v', 't', 'd'], () => (v0 + w.v) * w.t / 2 - w.d, () => Math.abs(w.d)], [['v_{0}', 'a', 't', 'd'], () => v0 * w.t + w.a * w.t * w.t / 2 - w.d, () => Math.abs(w.d)], [['v_{0}', 'v', 'a', 'd'], () => w.v * w.v - v0 * v0 - 2 * w.a * w.d, () => Math.max(w.v * w.v, v0 * v0)]]
      .some(([usa, residuo, escala]) => c.tiene(...usa) && Math.abs(residuo()) > 0.03 * escala());
    if (choca) return imposible('mruv', 'los datos se contradicen: con esos valores las cuentas no cierran entre sí', 'umi dato ojovái: upéicha umi cuenta nojojái');
  }
  for (const p of l.pide) {
    const texto = `${p.cola} ${p.frase}`;
    if (p.que === 'velocidad-inicial' || (p.que === 'velocidad' && quiereV0)) { hallar(c, 'v_{0}'); c.resultado('v_{0}', 'v-inicial', 'm/s'); }
    else if (p.que === 'velocidad-media') { if (!c.tiene('t')) hallar(c, 't'); if (!c.tiene('d')) hallar(c, 'd'); c.paso('v_{m}', 'd / t', 'm/s'); c.resultado('v_{m}', 'v-media', 'm/s'); }
    else if (/^velocidad(?:-final)?$/.test(p.que)) {
      if (c.tiene('v') && parar && frena && !rol.final) return null;
      hallar(c, 'v'); c.resultado('v', 'v-final', 'm/s');
      if (c.v.v < -1e-9) return imposible('mruv', 'con esos datos la velocidad daría negativa', 'umi dato reheve velocidad osẽta negativa');
    } else if (p.que === 'aceleracion') { hallar(c, 'a'); c.resultado('a', 'a', 'm/s²'); if (c.v.a < 0) c.nota('El signo menos quiere decir que frena.', 'Signo menos he’ise ofrenaha.'); }
    else if (p.que === 'tiempo') { hallar(c, 't'); c.resultado('t', 't', 's'); }
    else if (p.que === 'distancia') { if (/segundo numero|ultimo segundo|en el (?:primer|segundo|tercer|cuarto|quinto|ultimo) segundo/.test(texto)) return duda('mruv', 'piden solo el tramo de un segundo: calculá la distancia al final y al comienzo de ese segundo y restá', 'ojejerure peteĩ segundo año: ekalkula distancia ipahápe ha iñepyrũme, ha eipe’a'); hallar(c, 'd'); c.resultado('d', 'd', 'm'); }
    else return null;
  }
  if (c.mal) return c;
  if ((c.v.t ?? 1) < 0 || (c.v.d ?? 1) < -1e-9 || (c.v['v_{0}'] ?? 0) < -1e-9) return imposible('mruv', 'con esos datos el tiempo o la distancia darían negativos: revisá el enunciado', 'umi dato reheve tiempo térã distancia osẽta negativo: ehecha jey enunciado');
  for (const s of ['v_{0}', 'a', 't', 'v', 'd']) if (!c.tiene(s)) { const copia = Object.assign(Object.create(Object.getPrototypeOf(c)), c, { v: { ...c.v }, pasos: [], mal: null }); const x = hallar(copia, s); if (Number.isFinite(x)) c.extra = { ...(c.extra ?? {}), [s]: x }; }
  const todo = { ...c.v, ...(c.extra ?? {}) };
  const aux = { v: todo, mal: null, pruebas: c.pruebas, prueba: (...x) => c.prueba(...x) };
  comprobarMovimiento(aux);
  if (aux.mal) c.mal ??= aux.mal;
  return c;
}

/* ---------- Vertical ---------- */

export function vertical(l) {
  if (!soloDe(l, 'VTLAM') || !l.pide.length || !VERTICAL.test(l.s) || /horizontal|parabol|oblicu|angulo|avion|borde de (?:la|una) mesa|\brizo|\bradio\b|\bcurva/.test(l.s)) return null;
  // Un helicóptero quieto es un lugar alto; un globo que sube le da su velocidad a lo que suelta.
  const nave = /\b(?:globo|helicoptero|dron)\b/.test(l.s), naveQuieta = nave && /\b(?:globo|helicoptero|dron)\b(?: \w+){0,4} (?:detenid|quiet|suspendid|inmovil|parad|estacionad|flota)\w*/.test(l.s);
  const naveVa = nave && !naveQuieta ? (/\b(?:globo|helicoptero|dron)\b(?: \w+){0,4} (?:sub|asciend|elev)\w*/.test(l.s) ? 1 : /\b(?:globo|helicoptero|dron)\b(?: \w+){0,4} (?:baj|desciend)\w*/.test(l.s) ? -1 : 0) : 0;
  if (nave && !naveQuieta && !naveVa) return null;
  if (/fuerza|empuj|rozamiento|friccion|polea|energia|trabajo|potencia|resorte|presion|palanca|rampa|plano inclinado|paracaid|cuerda|cordel|\bhonda\b|revole\w+|\bgir[aoe]\w*|vueltas?\b|circunferencia|ascensor|elevador|grua|sonido|eco\b/.test(l.s)) return null;
  if (l.contadores.length || /\b(?:dos|ambos|segund[oa]) (?:piedras|pelotas|cuerpos|objetos|piedra|pelota|cuerpo|objeto)|\bal mismo tiempo\b|otra (?:piedra|pelota)|otro (?:cuerpo|objeto)/.test(l.s)) return null;
  const arriba = ARRIBA.test(l.s) || naveVa > 0, abajo = ABAJO.test(l.s) || naveVa < 0, suelta = SUELTA.test(l.s);
  const vs = l.de('V'), ts = l.de('T'), ls = l.de('L');
  const gq = g_(l).q;
  if (l.de('A').some(q => q !== gq)) return null;
  if (vs.length > 1 || ts.length > 1 || ls.length > 2) return duda('caida-libre', 'hay varios datos de la misma clase y no estoy seguro de cuál va en cada parte', 'oĩ heta dato peteĩchagua ha ndaikuaaporãi mava oho káda hendápe');
  const lanza = LANZA.test(l.s) || arriba || abajo;
  if (arriba && abajo) return duda('caida-libre', 'no me queda claro si lo lanzan hacia arriba o hacia abajo', 'nahesakãi chéve oñembohasápa yvate térã iguy gotyo');
  const c = new Cuaderno(l, 'caida-libre', null);
  masaDeMas(c, l);
  if (nave) { c.maneja.add('nave'); if (naveVa) c.nota('Al soltarlo sigue con la velocidad que traía: la misma que el que lo llevaba.', 'Ojepoi jave oreko gueteri velocidad oguerekova’ekue: ogueraháva mba’éva.'); }
  if (/\bregla\b/.test(l.s)) c.maneja.add('reaccion');
  const [t] = ts, [v] = vs;
  if (naveVa && !v) return falta('caida-libre', ['con qué velocidad se movía el que lo suelta', 'mba’e velocidad-pe omýi opoíva chugui']);
  const todo = l.s;
  const alLlegar = p => /lleg\w+|suelo|agua|impact\w*|choc\w+|toc\w+|al caer|abajo|final|golpe\w*/.test(`${p.cola} ${p.que}`) || (/lleg\w+|suelo|impact|toc\w+/.test(p.antes) && !t);
  const desdeAltura = q => /(?:desde|de (?:un|una|lo alto de)|en|sobre)(?: \w+){0,8} (?:de |a )?$|altura (?:de |inicial (?:de )?)?$|(?:puente|edificio|torre|terraza|balcon|techo|arbol|acantilado|azotea|ventana|escalera|pozo)(?: \w+){0,5} $/.test(l.antes(q, 70)) || /^ (?:de (?:altura|alto|profundidad)|del suelo|sobre el suelo)/.test(l.despues(q));

  /* -- Soltar -- */
  if (!arriba && !abajo && !(LANZA.test(l.s) && v)) {
    if (!suelta && !/lleg\w+ al suelo|caida/.test(todo)) return null;
    // Una velocidad: ¿llega al suelo con V, o la lanzan sin decir hacia dónde?
    if (v && !/(?:lleg|toc|impact|choc|golpe|alcanz|cuando|a que altura|velocidad (?:es|sea|sera|final)|adquier|tiene)/.test(todo)) return null;
    c.fija('v_{0}', 0, 'm/s', ['se suelta', 'ojepoi']);
    if (LANZA.test(l.s) && !/\bsuelt|\bsolt|dej\w* caer|\bca[ei]|\bcay|reposo|velocidad inicial/.test(l.s)) c.supone('Tomé que sale sin impulso (v_{0} = 0).', 'Aipyhy osẽha impulso’ỹre (v_{0} = 0).');
    let total = null, parcial = null;
    for (const q of ls) (desdeAltura(q) && !/(?:recorr\w+|cay\w+|cae|descend\w+|baj\w+|lleva\w*|haber caido) (?:ya )?$/.test(l.antes(q)) ? (total ? (parcial = q) : (total = q)) : (parcial = q));
    if (ls.length === 1 && !total) { total = parcial; parcial = null; }
    if (ls.length === 2 && (!total || !parcial)) return duda('caida-libre', 'hay dos alturas y no distingo cuál es cada una', 'oĩ mokõi altura ha ndaikuaái máva mba’e');
    ponerG(c, l);
    const g = c.v.g;
    if (parcial) {
      // Desde h hasta un punto del camino: una altura «del suelo» o «cuando cayó L».
      if (t || v || !l.pide.every(p => /^(?:velocidad|tiempo)$/.test(p.que)) || /suelo/.test(l.pide.map(p => p.cola).join(' ').replace(/L\d+ (?:del|sobre el) suelo/g, ''))) return duda('caida-libre', 'hay dos alturas: decime una sola pregunta por vez (desde dónde cae y qué querés saber)', 'oĩ mokõi altura: ere chéve peteĩ porandu (moõguipa ho’a ha mba’épa reikuaase)');
      const yaCayo = /(?:recorr\w+|cay\w+|cae|descend\w+|baj\w+|lleva\w*|haber caido) (?:ya )?$/.test(l.antes(parcial));
      if (!yaCayo && !/^ (?:del|sobre el|de altura)/.test(l.despues(parcial)) && !/altura (?:de )?$/.test(l.antes(parcial))) return duda('caida-libre', 'hay dos alturas y no distingo cuál es cada una', 'oĩ mokõi altura ha ndaikuaái máva mba’e');
      if (parcial.si >= total.si) return imposible('caida-libre', 'el segundo punto tiene que estar más abajo que el lugar de donde cae', 'pe mokõiha punto oĩva’erã iguýpeve ho’a haguégui');
      c.dato('h', total, 'm');
      if (yaCayo) c.dato('d', parcial, 'm'); else { c.dato('y', parcial, 'm'); c.paso('d', 'h − y', 'm', { porque: ['Lo que cayó hasta ese punto.', 'Ho’ava’ekue upe punto peve.'] }); }
      for (const p of l.pide) { if (p.que === 'velocidad') { c.paso('v', '√(v_{0}² + 2 · g · d)', 'm/s'); c.resultado('v', ['la velocidad en ese punto', 'velocidad upe punto-pe'], 'm/s'); } else { c.paso('t', '√(2 · d / g)', 's'); c.resultado('t', ['el tiempo hasta ese punto', 'tiempo upe punto peve'], 's'); } }
      if (/\botr[oa] (?:ventana|piso|balcon|punto|altura)/.test(l.s)) c.maneja.add('otro');
      const s2 = simular(0, g, Math.sqrt(2 * c.v.d / g));
      c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi', s2.x, c.v.d); if (c.tiene('v')) c.prueba('la velocidad en ese punto coincide', 'velocidad upépe ojojoguaite', s2.v, c.v.v);
      return c;
    }
    // ¿El tiempo es el de toda la caída o un instante en el medio?
    const instante = t && total && !/(?:tard\w+|demor\w+|en llegar|llega\w*(?: al \w+)? (?:en|a los))/.test(l.antes(t, 60));
    if (total) c.dato('h', total, 'm');
    if (t) c.dato('t', t, 's');
    if (v) c.dato('v', v, 'm/s');
    if (total && t && !instante) {
      if (Math.abs(g * t.si ** 2 / 2 - total.si) > 0.03 * total.si) return imposible('caida-libre', `los datos se contradicen: desde ${ver(total.si)} m tardaría ${ver(Math.sqrt(2 * total.si / g))} s en caer`, `umi dato ojovái: ${ver(total.si)} m guive otardáta ${ver(Math.sqrt(2 * total.si / g))} s ho’a hag̃ua`);
    }
    if (instante) {
      const tTotal = Math.sqrt(2 * total.si / g);
      if (t.si > tTotal * (1 + 1e-9)) return imposible('caida-libre', `a los ${ver(t.si)} s ya llegó al suelo: desde ${ver(total.si)} m tarda ${ver(tTotal)} s`, `${ver(t.si)} s-pe og̃uahẽma yvýpe: ${ver(total.si)} m guive otarda ${ver(tTotal)} s`);
      for (const p of l.pide) {
        if (/^velocidad(?:-final)?$/.test(p.que) && !/suelo|lleg|impact/.test(p.cola)) { c.paso('v', 'v_{0} + g · t', 'm/s'); c.resultado('v', 'v', 'm/s'); }
        else if (/^(?:distancia|caida)$/.test(p.que) && !/suelo|falta/.test(p.cola)) { c.paso('d', 'v_{0} · t + ½ · g · t²', 'm'); c.resultado('d', ['lo que cayó', 'ho’áma'], 'm'); }
        else if (/^(?:altura|distancia)$/.test(p.que)) { c.paso('d', 'v_{0} · t + ½ · g · t²', 'm', { porque: ['Lo que ya cayó.', 'Ho’amava.'] }); c.paso('y', 'h − d', 'm'); c.resultado('y', ['la altura a la que está', 'altura oĩháme'], 'm'); }
        else return duda('caida-libre', 'me das un instante y también la altura total: aclarame qué querés saber', 'reme’ẽ peteĩ instante ha altura total: ere porã mba’épa reikuaase');
      }
      c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi', simular(0, g, t.si).x, g * t.si ** 2 / 2);
      return c;
    }
    if (!total && !t && !v) return falta('caida-libre', ['la altura desde donde cae o el tiempo que tarda', 'altura ho’a haguégui térã tiempo otardáva']);
    for (const p of l.pide) {
      if (/^velocidad(?:-final)?$/.test(p.que)) {
        if (c.tiene('v')) return null;
        if (c.tiene('t')) c.paso('v', 'v_{0} + g · t', 'm/s'); else c.paso('v', '√(v_{0}² + 2 · g · h)', 'm/s');
        c.resultado('v', alLlegar(p) ? 'v-llegada' : 'v', 'm/s');
      } else if (p.que === 'tiempo') { if (c.tiene('v') && !c.tiene('h')) c.paso('t', '(v − v_{0}) / g', 's'); else c.paso('t', '√(2 · h / g)', 's'); c.resultado('t', 't', 's'); }
      else if (/^(?:altura|distancia|caida|profundidad|altura-maxima)$/.test(p.que)) {
        if (c.tiene('h')) return null;
        if (c.tiene('t')) c.paso('h', 'v_{0} · t + ½ · g · t²', 'm'); else c.paso('h', '(v² − v_{0}²) / (2 · g)', 'm');
        c.resultado('h', /^(?:distancia|caida)$/.test(p.que) ? ['lo que cae', 'mboýpa ho’a'] : 'h', 'm');
      } else if (/^aceleracion$|^gravedad$/.test(p.que)) c.resultado('g', ['la aceleración', 'aceleración'], 'm/s²');
      else return null;
    }
    const T = c.v.t ?? (c.tiene('h') ? Math.sqrt(2 * c.v.h / g) : c.v.v / g);
    const s1 = simular(0, g, T);
    if (c.tiene('h')) c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi', s1.x, c.v.h);
    if (c.tiene('v')) c.prueba('la velocidad crece 9,8 m/s cada segundo'.replace('9,8', ver(g)), `velocidad okakuaa ${ver(g)} m/s káda segundo`, s1.v, c.v.v);
    return c;
  }
  if (!lanza) return null;

  /* -- Lanzar hacia abajo -- */
  if (abajo) {
    if (!v && !pideAlgo(l, /^velocidad-inicial$/)) return falta('caida-libre', ['la velocidad con que lo lanzan', 'velocidad oñembohasa haguã']);
    if (ls.length > 1) return duda('caida-libre', 'hay dos alturas y no distingo cuál es cada una', 'oĩ mokõi altura ha ndaikuaái máva mba’e');
    if (v) c.dato('v_{0}', v, 'm/s');
    ponerG(c, l);
    const g = c.v.g;
    const [h] = ls;
    if (h) c.dato('h', h, 'm'); if (t) c.dato('t', t, 's');
    if (!v) {
      if (!h || !t) return falta('caida-libre', ['la altura y el tiempo', 'altura ha tiempo']);
      c.paso('v_{0}', 'h / t − ½ · g · t', 'm/s'); c.resultado('v_{0}', 'v-inicial', 'm/s');
      if (c.v['v_{0}'] < 0) return imposible('caida-libre', 'con esos datos no hace falta lanzarlo hacia abajo: tardaría menos cayendo solo', 'umi dato reheve natekotevẽi oñembohasa iguy gotyo');
      if (l.pide.length > 1) return null;
      c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi', simular(c.v['v_{0}'], g, c.v.t).x, c.v.h);
      return c;
    }
    if (!h && !t) return falta('caida-libre', ['la altura o el tiempo', 'altura térã tiempo']);
    if (h && t) {
      const tT = (-v.si + Math.sqrt(v.si ** 2 + 2 * g * h.si)) / g;
      if (t.si < tT * 0.97 && l.pide.every(p => /^(?:velocidad|altura|distancia|caida)$/.test(p.que))) {
        // Todavía está cayendo: se pide cómo va en ese instante.
        for (const p of l.pide) {
          if (p.que === 'velocidad') { c.paso('v', 'v_{0} + g · t', 'm/s'); c.resultado('v', 'v', 'm/s'); continue; }
          c.paso('d', 'v_{0} · t + ½ · g · t²', 'm', { porque: ['Lo que ya cayó.', 'Ho’amava.'] });
          if (p.que === 'altura') { c.paso('y', 'h − d', 'm'); c.resultado('y', ['la altura a la que está', 'altura oĩháme'], 'm'); } else c.resultado('d', ['lo que cayó', 'ho’áma'], 'm');
        }
        const s = simular(v.si, g, t.si);
        c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi', s.x, v.si * t.si + g * t.si ** 2 / 2); if (c.tiene('v')) c.prueba('la velocidad en ese instante coincide', 'velocidad upe jave ojojoguaite', s.v, c.v.v);
        return c;
      }
      if (Math.abs(tT - t.si) > 0.03 * tT) return duda('caida-libre', 'me das la altura y el tiempo, y no cierran entre sí: revisá el enunciado', 'reme’ẽ altura ha tiempo, ha nojojái: ehecha jey enunciado');
    }
    for (const p of l.pide) {
      if (/^velocidad(?:-final)?$/.test(p.que)) { if (t) c.paso('v', 'v_{0} + g · t', 'm/s'); else c.paso('v', '√(v_{0}² + 2 · g · h)', 'm/s'); c.resultado('v', h ? 'v-llegada' : 'v', 'm/s'); }
      else if (p.que === 'tiempo') { if (!c.tiene('v')) c.paso('v', '√(v_{0}² + 2 · g · h)', 'm/s'); c.paso('t', '(v − v_{0}) / g', 's'); c.resultado('t', 't', 's'); }
      else if (/^(?:altura|distancia|caida)$/.test(p.que) && !h) { c.paso('h', 'v_{0} · t + ½ · g · t²', 'm'); c.resultado('h', p.que === 'altura' ? 'h' : ['lo que baja', 'mboýpa oguejy'], 'm'); }
      else return null;
    }
    const T = c.v.t ?? (-v.si + Math.sqrt(v.si ** 2 + 2 * g * c.v.h)) / g;
    const s1 = simular(v.si, g, T);
    if (c.tiene('h')) c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi', s1.x, c.v.h);
    if (c.tiene('v')) c.prueba('la velocidad final coincide', 'velocidad ipahápe ojojoguaite', s1.v, c.v.v);
    return c;
  }

  /* -- Lanzar hacia arriba -- */
  if (!arriba) {
    // «se lanza una piedra a 20 m/s» sin decir hacia dónde.
    return v && LANZA.test(l.s) && !ls.length ? falta('caida-libre', ['si lo lanzan hacia arriba, hacia abajo o con un ángulo', 'oñembohasápa yvate, iguy gotyo térã ángulo reheve']) : null;
  }
  // Alturas: desde dónde sale (h₀), la máxima, o una que alcanza en el camino.
  let h0 = null, hMax = null, y = null;
  for (const q of ls) {
    const a = l.antes(q, 70);
    // Un pozo: cae más abajo de donde salió. El fondo es el nuevo «suelo».
    if (/(?:pozo|barranco|precipicio|profundidad)/.test(a.slice(-40)) || /^ (?:de profundidad|(?:mas )?abajo|por debajo)/.test(l.despues(q))) h0 = q;
    else if (naveVa) h0 = q;
    else if (/(?:altura maxima|como maximo|hasta(?: \w+){0,4}|alcanz\w+(?: \w+){0,5}|sub\w+(?: \w+){0,3}|lleg\w+ (?:a|hasta)(?: \w+){0,5})\s*$/.test(a) && !/(?:desde|edificio|puente|torre|terraza|azotea|balcon|acantilado)(?: (?!alcanz|lleg|sub|hasta)\w+){0,5}\s*$/.test(a)) hMax = hMax ? (y = q, hMax) : q;
    else if (/(?:desde|edificio|puente|torre|terraza|azotea|balcon|acantilado|techo|en lo alto|borde)(?: \w+){0,7}\s*$/.test(a)) h0 = q;
    else y = q;
  }
  if (y && (h0 || hMax) && ls.length === 2) return duda('caida-libre', 'hay dos alturas y no distingo cuál es cada una', 'oĩ mokõi altura ha ndaikuaái máva mba’e');
  if (y && !hMax && /(?:a que velocidad|velocidad|tiempo|cuando|instante)/.test(todo) && !/maxim/.test(l.antes(y, 40))) { /* pasa por una altura */ } else if (y && !hMax) { hMax = y; y = null; }
  ponerG(c, l);
  const g = c.v.g;
  if (!v) {
    // Se conoce la altura máxima o el tiempo: sale la velocidad inicial.
    if (hMax) c.dato('H_{máx}', hMax, 'm');
    else if (t && !h0) {
      const total = /(?:en el aire|volver|vuelve|regres\w+|total|en caer|llegar al suelo|vuelo|ida y vuelta)/.test(`${l.antes(t, 60)} ${l.despues(t, 50)}`);
      const subida = /(?:altura maxima|punto mas alto|en subir|sub\w+)/.test(`${l.antes(t, 60)} ${l.despues(t, 50)}`);
      if (total === subida) return duda('caida-libre', 'no me queda claro si ese tiempo es solo el de subida o el de todo el vuelo', 'nahesakãi chéve upe tiempo ha’épa ojupi jave año térã vuelo pukukue');
      if (total) { c.dato('t_{total}', t, 's'); c.paso('t_{sub}', 't_{total} / 2', 's', { porque: ['Tarda lo mismo en subir que en bajar.', 'Otarda peteĩcha ojupi ha oguejy hag̃ua.'] }); } else c.dato('t_{sub}', t, 's');
    } else return falta('caida-libre', ['la velocidad con que lo lanzan', 'velocidad oñembohasa haguã']);
    if (h0) return duda('caida-libre', 'sale desde una altura y no me das la velocidad: me falta un dato', 'osẽ altura guive ha nereme’ẽi velocidad: ofalta peteĩ dato');
    if (c.tiene('H_{máx}')) c.paso('v_{0}', '√(2 · g · H_{máx})', 'm/s'); else c.paso('v_{0}', 'g · t_{sub}', 'm/s');
  } else c.dato('v_{0}', v, 'm/s');
  if (h0) c.dato('h_{0}', h0, 'm');
  const v0 = c.v['v_{0}'], H0 = h0?.si ?? 0, tSub = v0 / g, hTop = H0 + v0 * v0 / (2 * g), tTot = (v0 + Math.sqrt(v0 * v0 + 2 * g * H0)) / g;
  if (v && hMax && Math.abs(hMax.si - (hTop - H0)) > 0.03 * hTop) {
    if (hMax.si > hTop) return imposible('caida-libre', `con ${ver(v0)} m/s sube como máximo ${ver(hTop - H0)} m: no llega a ${ver(hMax.si)} m`, `${ver(v0)} m/s reheve ojupi ${ver(hTop - H0)} m año: nog̃uahẽi ${ver(hMax.si)} m-pe`);
    y = hMax; hMax = null;
  } else if (v && hMax) c.dato('H_{máx}', hMax, 'm');
  if (v && t) c.dato('t', t, 's');
  if (v && t && t.si > tTot * (1 + 1e-9) && l.pide.length === 1 && l.pide[0].que === 'altura') {
    c.paso('t_{total}', h0 ? '(v_{0} + √(v_{0}² + 2 · g · h_{0})) / g' : '2 · v_{0} / g', 's', { porque: ['Lo que tarda en volver al suelo.', 'Otardáva ojevy hag̃ua yvýpe.'] });
    c.nota(`A los ${ver(t.si)} s ya cayó: está en el suelo.`, `${ver(t.si)} s-pe ho’áma: oĩ yvýpe.`);
    c.resultado('h', ['la altura a la que está', 'altura oĩháme'], 'm', 0);
    c.prueba('en ese tiempo vuelve al suelo', 'upe tiempo-pe ojevy yvýpe', H0 + simular(v0, -g, tTot).x + 1, 1, 1e-6);
    return c;
  }
  if (v && t && t.si > tTot * (1 + 1e-9)) return imposible('caida-libre', `a los ${ver(t.si)} s ya volvió a caer: está en el aire ${ver(tTot)} s`, `${ver(t.si)} s-pe ho’áma: oĩ aire-pe ${ver(tTot)} s`);
  if (y) c.dato('y', y, 'm');
  const subir = () => { if (!c.tiene('t_{sub}')) c.paso('t_{sub}', 'v_{0} / g', 's', { porque: ['Arriba de todo la velocidad es 0.', 'Yvatevévape velocidad ha’e 0.'] }); };
  // Sin velocidad de salida, el tiempo dado ya se usó para hallarla: no es un instante.
  const enT = v && t;
  for (const p of l.pide) {
    const cola = `${p.cola} ${p.que}`, frase = p.frase;
    const enArriba = /altura maxima|punto mas alto|en subir|sub\w+|arriba de todo|lo mas alto|deten\w+/.test(cola);
    if (/^velocidad-inicial$/.test(p.que) || (/^velocidad$/.test(p.que) && !v && /lanz|tir|sal|inicial|arroj|dispar|pate|salt/.test(`${cola} ${p.antes}`))) { c.resultado('v_{0}', 'v-inicial', 'm/s'); }
    else if (p.que === 'altura-maxima' || (/^(?:altura|distancia)$/.test(p.que) && !enT && !y && !/edificio|puente|torre|desde/.test(cola))) {
      if (!c.tiene('H_{máx}')) c.paso('H_{máx}', h0 ? 'h_{0} + v_{0}² / (2 · g)' : 'v_{0}² / (2 · g)', 'm');
      c.resultado('H_{máx}', h0 ? ['la altura máxima desde el suelo', 'altura máxima yvy guive'] : 'Hmax', 'm');
      if (!h0 && lugarAlto(l)) c.nota('Es la altura contada desde donde sale, no desde el suelo.', 'Ha’e altura osẽha guive, ndaha’éi yvy guive.');
    } else if (p.que === 'tiempo') {
      const TODO = /en el aire|volver|vuelve|regres|total|suelo|caer|cae\b|vuelo|mano|de nuevo|punto de partida|dur[ae]|permanec|fondo/;
      const total = TODO.test(cola) || (!enArriba && TODO.test(frase.slice(frase.indexOf(p.cola)))) || /en el aire|tiempo de vuelo/.test(p.antes);
      if (enArriba && !total) { subir(); c.resultado('t_{sub}', ['el tiempo de subida', 'tiempo ojupi jave'], 's'); }
      else if (/\bbajar?\b|de bajada/.test(cola) && !h0) { subir(); c.resultado('t_{sub}', ['el tiempo de bajada (igual al de subida)', 'tiempo oguejy jave (ojojoguáva)'], 's'); }
      else if (total) {
        if (h0) c.paso('t_{total}', '(v_{0} + √(v_{0}² + 2 · g · h_{0})) / g', 's'); else if (!c.tiene('t_{total}')) c.paso('t_{total}', '2 · v_{0} / g', 's', { porque: ['Tarda lo mismo en subir que en bajar.', 'Otarda peteĩcha ojupi ha oguejy hag̃ua.'] });
        c.resultado('t_{total}', ['el tiempo total en el aire', 'tiempo total aire-pe'], 's');
      } else if (y) {
        // Pasa dos veces por la misma altura: al subir y al bajar.
        const soloSube = /primera vez|\bsubiendo|al subir/.test(frase), soloBaja = /segunda vez|\bbajando|al bajar|de vuelta/.test(frase);
        if (H0) return null;
        if (!soloBaja) { c.paso('t_{1}', '(v_{0} − √(v_{0}² − 2 · g · y)) / g', 's', { porque: ['Cuando pasa subiendo.', 'Ohasa jave ojupívo.'] }); c.resultado('t_{1}', ['el instante en que pasa subiendo', 'ohasa jave ojupívo'], 's'); c.prueba('en ese instante está a esa altura', 'upe jave oĩ upe altura-pe', simular(v0, -g, c.v['t_{1}']).x, y.si); }
        if (!soloSube) { c.paso('t_{2}', '(v_{0} + √(v_{0}² − 2 · g · y)) / g', 's', { porque: ['Cuando pasa de nuevo, bajando.', 'Ohasa jey jave, oguejývo.'] }); c.resultado('t_{2}', ['el instante en que pasa bajando', 'ohasa jave oguejývo'], 's'); c.prueba('y en el otro también', 'ha ambuépe avei', simular(v0, -g, c.v['t_{2}']).x, y.si); }
      }
      else return duda('caida-libre', 'no me queda claro si querés el tiempo de subida o el de todo el vuelo', 'nahesakãi reipotápa tiempo ojupi jave térã vuelo pukukue');
    } else if (/^velocidad(?:-final)?$/.test(p.que)) {
      if (enT) { c.paso('v', 'v_{0} − g · t', 'm/s'); c.resultado('v', 'v', 'm/s'); if (c.v.v < -1e-9) c.nota('El signo menos quiere decir que ya está bajando.', 'Signo menos he’ise oguejymaha.'); }
      else if (y) { c.paso('v', '√(v_{0}² − 2 · g · y)', 'm/s'); c.resultado('v', 'v', 'm/s'); }
      else if (enArriba) { c.fija('v', 0, 'm/s', ['en el punto más alto', 'yvatevévape']); c.resultado('v', ['la velocidad en el punto más alto', 'velocidad yvatevévape'], 'm/s', 0); }
      else if (/suelo|lleg|volver|vuelve|cae|regres|mano|final|impact|toc/.test(cola + p.antes)) { c.paso('v', h0 ? '√(v_{0}² + 2 · g · h_{0})' : 'v_{0} + 0', 'm/s', h0 ? {} : { formula: 'v = v_{0}', porque: ['Sin aire, vuelve con la misma rapidez con que salió.', 'Aire’ỹre, ojevy peteĩ rapidez-pe osẽ haguéicha.'] }); c.resultado('v', 'v-llegada', 'm/s'); }
      else return null;
    } else if (/^(?:altura|distancia)$/.test(p.que) && enT) { c.paso('h', h0 ? 'h_{0} + v_{0} · t − ½ · g · t²' : 'v_{0} · t − ½ · g · t²', 'm'); c.resultado('h', p.que === 'altura' || h0 ? ['la altura a la que está', 'altura oĩháme'] : 'h', 'm'); if (p.que === 'distancia' && t.si > tSub) return duda('caida-libre', 'ya está bajando: decime si querés la altura a la que está o el camino total', 'oguejýma: ere reipotápa altura oĩháme térã tape pukukue'); }
    else if (p.que === 'aceleracion' || p.que === 'gravedad') c.resultado('g', ['la aceleración (siempre la de la gravedad)', 'aceleración (gravedad mba’e akóinte)'], 'm/s²');
    else return null;
  }
  const arribaSim = simular(v0, -g, tSub);
  c.prueba('sumando la subida de a tramos cortitos', 'ambojoapy rupi ojupíva michĩmi', H0 + arribaSim.x, hTop);
  if (c.tiene('H_{máx}')) c.prueba('la altura máxima coincide', 'altura máxima ojojoguaite', c.v['H_{máx}'], hMax && !v ? H0 + arribaSim.x : hTop, 0.03);
  if (c.tiene('t_{total}')) c.prueba('en ese tiempo vuelve al suelo', 'upe tiempo-pe ojevy yvýpe', H0 + simular(v0, -g, c.v['t_{total}']).x + 1, 1, 1e-6);
  if (c.tiene('h') && t) c.prueba('la altura en ese instante coincide', 'altura upe jave ojojoguaite', H0 + simular(v0, -g, t.si).x, c.v.h);
  if (c.tiene('v') && t) c.prueba('la velocidad en ese instante coincide', 'velocidad upe jave ojojoguaite', simular(v0, -g, t.si).v, c.v.v);
  return c;
}
