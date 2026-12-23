// Lo que hace la IA y cómo se comprueba. La usan el servidor, antes de mandar la
// respuesta, y la app, antes de mostrarla: es la misma puerta puesta dos veces.
//
// La IA no escribe Física. Lee: copia el enunciado de una foto, reescribe un
// problema para que lo resuelva el motor o elige qué fichas revisadas sirven. Todo
// lo que ve el estudiante sale del motor o de las fichas.
import { sanitizeMarkup } from '../utils/validation.js';
import { CONCEPTOS, fichaPorId } from './motor/conceptos.js';
import { leerMensaje } from './motor/conversar.js';
import { dichosConPalabras } from './motor/numeros.js';
import { topicTutorAnswer } from './topicTutor.js';

const en = (lang, es, gn) => (lang === 'es' ? es : gn);
const una = (valor, largo) => String(valor ?? '').replace(/\s+/g, ' ').replace(/[«»]/g, '"').trim().slice(0, largo);

/* ---------- Las fichas ---------- */

export const fichasQueExisten = ids => [...new Set(Array.isArray(ids) ? ids : [])].filter(id => typeof id === 'string' && fichaPorId(id)).slice(0, 3);
/** «identificador: pregunta que contesta», para que la IA elija. */
export const indiceDeFichas = () => CONCEPTOS.map(f => `${f.id}: ${f.pregunta[0]}`).join('\n');
/** Las fichas enteras, para que la IA compruebe si contestan. */
export const textoDeFichas = ids => fichasQueExisten(ids).map(id => { const f = fichaPorId(id); return `[${id}] ${f.pregunta[0]}\n${f.es}`; }).join('\n\n');

/**
 * Fichas que eligió la IA. Se muestra qué pregunta contesta cada una, así se nota
 * si entendió otra cosa, y si no es justo lo que preguntó se dice.
 */
export function mostrarFichas(ids, justa, lang) {
  const i = lang === 'es' ? 0 : 1, fichas = fichasQueExisten(ids).map(fichaPorId), texto = f => (i ? f.gn : f.es);
  // Un saludo o una ficha de cuidado hablan solas.
  const sola = fichas.find(f => !['concepto', 'trampa'].includes(f.clase));
  if (sola) return texto(sola);
  if (justa) return `${en(lang, 'Te contesto esta pregunta', 'Ambohovái ko porandu')}: «${fichas[0].pregunta[i]}»\n\n${texto(fichas[0])}`;
  return [
    en(lang, 'No tengo una respuesta justa para eso, pero esto sí lo tengo revisado y te puede servir:', 'Ndarekói peteĩ ñembohovái upevarãite, ha katu kóva ojehechajeýma ha ikatu oipytyvõ:'),
    ...fichas.map(f => `«${f.pregunta[i]}»\n${texto(f)}`),
  ].join('\n\n');
}

/* ---------- Lo que la IA lee: una foto o un problema escrito de otra forma ---------- */

/** Separa lo que la IA copió de la foto. Devuelve { origen, enunciado, dudas } o null si no hay un ejercicio. */
export function leerTranscripcion(bruto) {
  const limpio = sanitizeMarkup(String(bruto ?? '')).replace(/\s*\n\s*/g, '\n');
  const enunciado = una(/ENUNCIADO:\s*([\s\S]*?)(?=\n\s*(?:DUDAS|PASOS):|$)/i.exec(limpio)?.[1] ?? limpio, 900);
  const dudas = una((/DUDAS:\s*([^\n]+)/i.exec(limpio)?.[1] ?? '').replace(/^\W*(?:ninguna?|no hay|nada|sin dudas)\b.*$/i, ''), 200);
  return /SIN EJERCICIO/i.test(limpio) || !esEnunciado(enunciado) ? null : { origen: 'foto', enunciado, dudas };
}
function esEnunciado(texto) {
  if (typeof texto !== 'string' || texto.length < 12 || /https?:|www\./i.test(texto)) return false;
  const l = leerMensaje(texto);
  return l.datos.length > 0 || l.pide.length > 0;
}

// Datos que se dicen sin número. Si aparecen en el enunciado reescrito y el
// estudiante no los dio, los puso la IA.
const SIN_NUMERO = [
  /repos[oa]|quiet[oa]|detenid[oa]|parad[oa]|se suelta|suelt|se deja caer|dej\w+ caer|se cae|cae\b|solta|opoi|oheja|ho['’]a|arranca|empieza|desde cero|semaforo/i,
  /se detiene|\bpar(?:o|a|ó|e|amos|aron|ar)\b|hasta (?:frenar|detener)|fren[aoeó]|opyta/i,
  /sin (?:rozamiento|friccion|fricción|aire|resistencia)|lis[oa]\b|hielo|despreci/i,
  /horizontal/i, /vertical|hacia arriba|para arriba|hacia abajo|yvate|yvype/i,
  /luna|marte|jupiter|júpiter|saturno|planeta|jasy/i,
  /constante|parejo|uniforme|siempre igual/i,
  /mismo sentido|misma direccion|misma dirección|junt[oa]s|a favor/i, /contrari|opuest|en contra|al encuentro|uno hacia el otro|enfrentad/i,
];
const igual = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * ¿El problema que reescribió la IA es el que escribió el estudiante?
 * → null (inventó o cambió un número), 'igual' o 'confirmar' (agregó una
 * condición, le puso unidad a un número o dejó un dato afuera).
 */
export function mismoProblema(original, reescrito) {
  if (!esEnunciado(reescrito)) return null;
  const suyos = leerMensaje(original).datos, nuevos = leerMensaje(reescrito).datos.filter(q => q.texto === undefined || /\d/.test(q.texto) || q.dim);
  const usados = new Set(); let asume = false;
  for (const q of nuevos) {
    // «Se para» y «parte del reposo» son una velocidad de 0 dicha con palabras.
    // Si el estudiante no lo dijo claro, se le pregunta.
    if (q.dim === 'velocidad' && q.si === 0 && !suyos.some(p => p.dim === 'velocidad' && p.si === 0)) { if (!SIN_NUMERO.slice(0, 2).some(re => re.test(original))) asume = true; continue; }
    const i = suyos.findIndex((p, j) => !usados.has(j) && (p.dim === q.dim ? igual(p.si, q.si) : !p.dim && igual(p.valor, q.valor)));
    const j = i >= 0 ? i : suyos.findIndex(p => (p.dim === q.dim && igual(p.si, q.si)));
    if (j < 0) {
      // «Venía a setenta y dos»: el número está en palabras y sin unidad.
      if (!dichosConPalabras(original).some(n => igual(n, q.valor))) return null;
      asume = true; continue;
    }
    usados.add(j); if (suyos[j].dim !== q.dim) asume = true;
  }
  const olvida = suyos.some((p, j) => p.dim && !usados.has(j));
  return asume || olvida || SIN_NUMERO.some(re => re.test(reescrito) && !re.test(original)) ? 'confirmar' : 'igual';
}

/**
 * Lo que se le dice al estudiante sobre un enunciado que leyó la IA: qué se
 * entendió y la solución del motor. La IA no pone ningún número propio.
 * `lectura`: { origen: 'foto' | 'mensaje', enunciado, dudas, confirmar }.
 * `resuelto` dice si el motor llega al resultado con ese enunciado.
 */
export function contarLectura(lectura, lang) {
  if (!lectura || !esEnunciado(lectura.enunciado)) {
    return { message: en(lang, 'No encontré un ejercicio de Física en la foto. Probá con más luz y el cuaderno derecho, o escribime el enunciado.', 'Ndajuhúi ejercicio Física-gua ta’ãngápe. Eñeha’ã jey tesakã porãve reheve, térã ehai chéve enunciado.'), widget: null };
  }
  const foto = lectura.origen !== 'mensaje', enunciado = una(lectura.enunciado, 900), dudas = una(lectura.dudas, 200);
  const inicio = `${foto ? en(lang, 'Leí esto en tu foto', 'Kóva amoñe’ẽ nde ta’ãngápe') : en(lang, 'Entendí esto', 'Kóva aikũmby')}: «${enunciado}»`;
  const motor = topicTutorAnswer(enunciado, [], lang), comprobado = motor?.seguro ? motor : null, resuelto = Boolean(comprobado && !comprobado.releer);
  if (dudas || lectura.confirmar) {
    return {
      resuelto,
      message: [inicio, dudas && `${en(lang, 'No estoy seguro de haber leído bien esto', 'Ndaikuaaporãi amoñe’ẽ porãpa kóva')}: ${dudas}`,
        en(lang, '¿Es así? Si está bien, escribí «sí» y lo resuelvo. Si algo no es así, contame qué cambia.', '¿Upéichapa? Oĩ porãramo, ehai «heẽ» ha aresolve. Oĩramo ivaíva, ere chéve mba’épa okambia.')].filter(Boolean).join('\n\n'),
      widget: null,
    };
  }
  return {
    message: [
      inicio,
      comprobado?.message ?? en(lang, 'Todavía no puedo resolver ese problema con una cuenta comprobada. Decime qué parte no te sale y la vemos.', 'Ndaikatúi gueteri aresolve upe problema cuenta ojehechajeýva reheve. Ere chéve mba’épa hasy ndéve ha jahecha.'),
      foto && en(lang, 'Fijate que los números sean los de tu cuaderno. Si leí algo mal, escribime el enunciado corregido.', 'Ehecha umi número ha’épa nde cuaderno-pegua. Amoñe’ẽ vaíramo, ehai chéve enunciado oĩporãva.'),
    ].filter(Boolean).join('\n\n'),
    widget: comprobado?.widget ?? null, resuelto,
  };
}
