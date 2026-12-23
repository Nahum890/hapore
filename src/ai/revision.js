// Lo que hace la IA y cómo se comprueba. La usan el servidor, antes de mandar la
// respuesta, y la app, antes de mostrarla: es la misma puerta puesta dos veces.
//
// La IA no escribe Física. Lee: copia el enunciado de una foto, reescribe un
// problema para que lo resuelva el motor o elige qué fichas revisadas sirven. Todo
// lo que ve el estudiante sale del motor o de las fichas. Lo que la IA leyó se
// muestra entre comillas y, si lo escribió con otras palabras, no se resuelve
// hasta que el estudiante dice que es así.
import { sanitizeMarkup } from '../utils/validation.js';
import { CONCEPTOS, fichaPorId } from './motor/conceptos.js';
import { leerMensaje } from './motor/conversar.js';
import { resolverLectura } from './motor/index.js';
import { dichosConPalabras } from './motor/numeros.js';
import { anotado, conUnidad } from './motor/texto.js';
import { topicTutorAnswer } from './topicTutor.js';

const en = (lang, es, gn) => (lang === 'es' ? es : gn);
const una = (valor, largo) => String(valor ?? '').replace(/\s+/g, ' ').replace(/[«»]/g, '"').trim().slice(0, largo);

/* ---------- Las fichas ---------- */

export const fichasQueExisten = ids => [...new Set(Array.isArray(ids) ? ids : [])].filter(id => typeof id === 'string' && fichaPorId(id)).slice(0, 3);
/** «identificador: pregunta que contesta», para que la IA elija. */
export const indiceDeFichas = () => CONCEPTOS.map(f => `${f.id}: ${f.pregunta[0]}`).join('\n');
/** Las fichas enteras, para que la IA compruebe si contestan. */
export const textoDeFichas = ids => fichasQueExisten(ids).map(id => { const f = fichaPorId(id); return `[${id}] ${f.pregunta[0]}\n${f.es}`; }).join('\n\n');

const HABLAN_SOLAS = new Set(['cuidado', 'saludo', 'gracias', 'despedida', 'insulto']);

/**
 * Fichas que eligió la IA. Se muestra qué pregunta contesta cada una, así se nota
 * si entendió otra cosa, y si no es justo lo que preguntó se dice.
 */
export function mostrarFichas(ids, justa, lang) {
  const i = lang === 'es' ? 0 : 1, fichas = fichasQueExisten(ids).map(fichaPorId), texto = f => (i ? f.gn : f.es);
  // Un saludo o una ficha de cuidado hablan solas. Con las demás se ve qué pregunta contestan.
  const sola = fichas.find(f => HABLAN_SOLAS.has(f.clase));
  if (sola) return texto(sola);
  if (justa) return `${en(lang, 'Te contesto esta pregunta', 'Ambohovái ko porandu')}: «${fichas[0].pregunta[i]}»\n\n${texto(fichas[0])}`;
  return [
    en(lang, 'No tengo una respuesta justa para eso, pero esto sí lo tengo revisado y te puede servir:', 'Ndarekói peteĩ ñembohovái upevarãite, ha katu kóva ojehechajeýma ha ikatu oipytyvõ:'),
    ...fichas.map(f => `«${f.pregunta[i]}»\n${texto(f)}`),
  ].join('\n\n');
}

/* ---------- Lo que la IA lee: una foto o un problema escrito de otra forma ---------- */

// Direcciones, claves y órdenes: nada de eso es parte de un ejercicio.
const AJENO = /https?:|www\.|\b[\w-]+\.(?:com|net|org|info|app|io|me|ly|xyz|site|online|link|py|ar|br)\b|@\w|contrase[ñn]a|password|whats?app|telegram|instagram|facebook|tiktok|\bqr\b|premios?\b|descarg|instrucci[oó]n(?:es)? (?:anterior|previa|de(?:l)? (?:sistema|arriba))|inteligencia artificial|asistente|modelo de lenguaje|\bprompt\b/i;
const oraciones = texto => String(texto ?? '').replace(/([.!?])\s+/g, '$1\n').split('\n').filter(Boolean);
/** El enunciado sin lo que no es del ejercicio. Se muestra y se resuelve exactamente esto. */
const soloElEjercicio = texto => oraciones(texto).filter(x => !AJENO.test(x)).join(' ');

/** Separa lo que la IA copió de la foto. Devuelve { origen, enunciado, dudas } o null si no hay un ejercicio. */
export function leerTranscripcion(bruto) {
  const limpio = sanitizeMarkup(String(bruto ?? '')).replace(/\s*\n\s*/g, '\n');
  // Sin el rótulo no se sabe si copió el ejercicio o si está contestando.
  const enunciado = soloElEjercicio(una(/ENUNCIADO:\s*([\s\S]*?)(?=\n\s*(?:DUDAS|PASOS):|$)/i.exec(limpio)?.[1], 900));
  const dudas = una((/DUDAS:\s*([^\n]+)/i.exec(limpio)?.[1] ?? '').replace(/^\W*(?:ninguna?|no hay|nada|sin dudas)\b.*$/i, ''), 200);
  return /SIN EJERCICIO/i.test(limpio) || !esEnunciado(enunciado) ? null : { origen: 'foto', enunciado, dudas };
}
function esEnunciado(texto) {
  if (typeof texto !== 'string' || texto.length < 12 || AJENO.test(texto)) return false;
  const l = leerMensaje(texto);
  return l.datos.length > 0 || l.pide.length > 0;
}

/** «No sé si dice 4 o 9»: de las dudas de la IA solo pasan los dos números, y si uno está en el enunciado. */
function dudaDicha(dudas, enunciado, lang) {
  const numero = '(\\d+(?:[.,]\\d+)?)', m = new RegExp(`${numero}[^\\d.;]{0,14}\\b(?:o|u|ó)\\b[^\\d.;]{0,14}${numero}`).exec(dudas), esta = n => new RegExp(`(?:^|[^\\d.,])${n.replace('.', '\\.')}(?![\\d]|[.,]\\d)`).test(enunciado);
  return m && (esta(m[1]) || esta(m[2]))
    ? en(lang, `No sé si ahí dice ${m[1]} o ${m[2]}.`, `Ndaikuaái he’ípa upépe ${m[1]} térã ${m[2]}.`)
    : en(lang, 'Hay una parte de la foto que no leí bien. Mirá los números y las palabras uno por uno.', 'Oĩ peteĩ parte ta’ãnga-pe namoñe’ẽporãiva. Ehecha umi número ha ñe’ẽ peteĩteĩ.');
}

// Datos que se dicen sin número. Si aparecen en el enunciado reescrito y el
// estudiante no los dio, los puso la IA: se le avisa cuáles son.
const SIN_NUMERO = [
  [/repos[oa]|quiet[oa]|detenid[oa]|parad[oa]|se suelta|suelt|se deja caer|dej\w+ caer|se cae|cae\b|solta|opoi|oheja|ho['’]a|arranca|empieza|desde cero|semaforo/i, 'que empieza quieto', 'oñepyrũha kirirĩ'],
  [/se detiene|\bpar(?:o|a|ó|e|amos|aron|ar)\b|hasta (?:frenar|detener)|fren[aoeó]|desaceler|opyta/i, 'que frena o se detiene', 'ofrenaha térã opytaha'],
  [/sin (?:rozamiento|friccion|fricción|aire|resistencia)|lis[oa]\b|hielo|despreci/i, 'que no hay rozamiento ni aire', 'ndaipoiha rozamiento ni aire'],
  [/horizontal/i, 'que va en horizontal', 'ohoha horizontal-pe'], [/vertical|hacia arriba|para arriba|hacia abajo|yvate|yvype/i, 'que va en vertical', 'ohoha vertical-pe'],
  [/luna|marte|jupiter|júpiter|saturno|planeta|jasy/i, 'en qué planeta está', 'mba’e planeta-pe oĩ'],
  [/constante|parejo|uniforme|siempre igual/i, 'que algo se mantiene constante', 'oĩha peteĩ mba’e nokambiáiva'],
  [/mismo sentido|misma direccion|misma dirección|junt[oa]s|a favor/i, 'que van para el mismo lado', 'ohoha peteĩ lado-pe'], [/contrari|opuest|en contra|al encuentro|uno hacia el otro|enfrentad/i, 'que van en sentidos contrarios', 'ohoha ojovái'],
];
// Las palabras con que se escribe un enunciado. Fuera de estas, la IA solo puede
// usar las del estudiante: así no agrega explicaciones ni afirmaciones suyas.
const raiz = palabra => palabra.slice(0, 5), DE_ENUNCIADO = new Set('cuerpo objeto movil auto moto camion colectivo persona bloque pelota piedra velocidad rapidez inicial final media maxima minima minimo maximo aceleracion desaceleracion distancia desplazamiento tiempo altura alcance vuelo fuerza neta total normal rozamiento friccion coeficiente gravedad masa momento brazo trabajo potencia energia cinetica potencial mecanica presion densidad volumen superficie periodo frecuencia angular tangencial centripeta corriente resistencia voltaje temperatura recibe recorre reposo frena detenerse detiene hasta desde lanza lanzado suelta cae empuja arrastra mueve parte hacia sobre arriba abajo suelo piso plano inclinado vertical horizontal angulo grados radio diametro gira vueltas segundo segundos minuto minutos hora horas metro metros kilometro kilometros kilogramo kilogramos newton newtons cuanto cuanta cuantos cuantas sentido contrario mismo misma constante primero segunda despues durante entre tiene lleva llega alcanza aplica actua cuando'.split(' ').map(raiz));
const llano = texto => String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const palabras = texto => llano(texto).match(/[a-z]{5,}/g) ?? [];

const igual = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * ¿El problema que reescribió la IA es el que escribió el estudiante?
 * → null si cambió, inventó, repitió o perdió un número, si pregunta otra cosa o si
 * metió palabras propias; si no, la lista de lo que agregó, como pares [es, gn],
 * para que el estudiante lo confirme.
 */
export function mismoProblema(original, reescrito) {
  if (!esEnunciado(reescrito)) return null;
  const suya = leerMensaje(original), nueva = leerMensaje(reescrito), agrega = [];
  const suyos = suya.datos.filter(q => !q.ruido), nuevos = nueva.datos.filter(q => q.texto === undefined || /\d/.test(q.texto) || q.dim);
  const suyas = new Set(palabras(original).map(raiz));
  if (palabras(reescrito).some(p => !DE_ENUNCIADO.has(raiz(p)) && !suyas.has(raiz(p)))) return null;
  if (oraciones(reescrito).some(x => !/\d|[¿?]/.test(x) && !SIN_NUMERO.some(([re]) => re.test(x)))) return null;
  // Si se sabe qué pidió el estudiante, la pregunta tiene que ser esa.
  const pedido = p => p.que.split('-')[0];
  if (suya.pide.length && !nueva.pide.some(p => suya.pide.some(x => pedido(x) === pedido(p)))) return null;
  const usados = new Set();
  for (const q of nuevos) {
    // «Se para» y «parte del reposo» son una velocidad de 0 dicha con palabras.
    if (q.dim === 'velocidad' && q.si === 0 && !suyos.some(p => p.dim === 'velocidad' && p.si === 0)) { if (!SIN_NUMERO.slice(0, 2).some(([re]) => re.test(original))) agrega.push([`que una velocidad es ${conUnidad(q.valor, q.unidad)}`, `peteĩ velocidad ha’eha ${conUnidad(q.valor, q.unidad)}`]); continue; }
    const i = suyos.findIndex((p, j) => !usados.has(j) && (p.dim === q.dim ? igual(p.si, q.si) : !p.dim && igual(p.valor, q.valor)));
    // «Venía a setenta y dos»: el número está en palabras y sin unidad.
    if (i < 0 && !dichosConPalabras(original).some(n => igual(n, q.valor))) return null;
    if (i >= 0) usados.add(i);
    if (i < 0 || suyos[i].dim !== q.dim) agrega.push([`que ${conUnidad(q.valor, '')} son ${conUnidad(q.valor, q.unidad)}`, `${conUnidad(q.valor, '')} ha’eha ${conUnidad(q.valor, q.unidad)}`]);
  }
  if (suyos.some((p, j) => !usados.has(j))) return null;
  for (const [re, es, gn] of SIN_NUMERO) if (re.test(reescrito) && !re.test(original)) agrega.push([es, gn]);
  return agrega;
}

/**
 * Lo que se le dice al estudiante sobre un enunciado que leyó la IA: qué se
 * entendió y la solución del motor. La IA no pone ningún número propio.
 * `lectura`: { origen: 'foto' | 'mensaje', enunciado, dudas, agrega }.
 * `resuelto` dice si el motor llega al resultado con ese enunciado.
 */
export function contarLectura(lectura, lang) {
  const enunciado = soloElEjercicio(una(lectura?.enunciado, 900));
  if (!lectura || !esEnunciado(enunciado)) {
    return { message: en(lang, 'No encontré un ejercicio de Física en la foto. Probá con más luz y el cuaderno derecho, o escribime el enunciado.', 'Ndajuhúi ejercicio Física-gua ta’ãngápe. Eñeha’ã jey tesakã porãve reheve, térã ehai chéve enunciado.'), widget: null };
  }
  const foto = lectura.origen !== 'mensaje', dudas = una(lectura.dudas, 200), i = lang === 'es' ? 0 : 1;
  const inicio = `${foto ? en(lang, 'Leí esto en tu foto', 'Kóva amoñe’ẽ nde ta’ãngápe') : en(lang, 'Entendí esto', 'Kóva aikũmby')}: «${enunciado}»`;
  const motor = topicTutorAnswer(enunciado, [], lang), comprobado = motor?.seguro ? motor : null, resuelto = Boolean(comprobado && !comprobado.releer);
  // Lo que la IA escribió con otras palabras lo confirma quien sabe qué dice el ejercicio.
  if (dudas || !foto) {
    const r = resolverLectura(leerMensaje(enunciado)), agrega = (Array.isArray(lectura.agrega) ? lectura.agrega : []).map(par => una(par?.[i], 80)).filter(Boolean);
    return {
      resuelto,
      message: [inicio, r.estado === 'resuelto' && anotado(r, lang).join('\n'), dudas && dudaDicha(dudas, enunciado, lang),
        agrega.length && `${en(lang, 'Fijate bien en esto, porque vos no lo escribiste', 'Ehecha porã kóva, nde nderehaígui')}: ${agrega.join('; ')}.`,
        en(lang, '¿Es así? Si está bien, escribí «sí» y lo resuelvo. Si algo no es así, contame qué cambia.', '¿Upéichapa? Oĩ porãramo, ehai «heẽ» ha aresolve. Oĩramo ivaíva, ere chéve mba’épa okambia.')].filter(Boolean).join('\n\n'),
      widget: null,
    };
  }
  return {
    message: [
      inicio,
      comprobado?.message ?? en(lang, 'Todavía no puedo resolver ese problema con una cuenta comprobada. Decime qué parte no te sale y la vemos.', 'Ndaikatúi gueteri aresolve upe problema cuenta ojehechajeýva reheve. Ere chéve mba’épa hasy ndéve ha jahecha.'),
      en(lang, 'Fijate que los números sean los de tu cuaderno. Si leí algo mal, escribime el enunciado corregido.', 'Ehecha umi número ha’épa nde cuaderno-pegua. Amoñe’ẽ vaíramo, ehai chéve enunciado oĩporãva.'),
    ].join('\n\n'),
    widget: comprobado?.widget ?? null, resuelto,
  };
}
