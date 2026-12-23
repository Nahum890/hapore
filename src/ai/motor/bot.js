// La puerta del chat: si el mensaje es un problema con datos (o sigue a uno),
// contesta el motor con la cuenta comprobada, o se dice qué falta. Ninguna otra
// parte del bot puede poner un número en un problema.
import { coincide, confirmado, contestaElDato, conversacion, esProblema, leerMensaje, revisar, seguir } from './conversar.js';
import { resolverLectura } from './index.js';
import { avisar, conUnidad, escribir, resultados } from './texto.js';

/** El lanzamiento se puede abrir en el simulador con estos mismos datos. */
function cuadernoDeLanzamiento(r, lang, nombre) {
  const { lanzamiento, pasos } = r.c;
  if (!lanzamiento || r.escenario !== 'parabolico') return null;
  return {
    type: 'notebook', title: nombre, params: { v0: lanzamiento.v0, angle: lanzamiento.angle, g: lanzamiento.g, h0: lanzamiento.h0 },
    steps: pasos.map((p, i) => ({ title: `${i + 1}. ${p.sim}`, lines: [p.porque ? p.porque[lang === 'es' ? 0 : 1] : '', p.reemplazo].filter(Boolean), formula: p.formula })),
    answer: resultados(r).map(x => x.texto).join(' · '),
  };
}

// «Una pelota sale a 20 m/s con 30°», sin decir qué piden. Un lanzamiento con sus
// dos datos se resuelve entero; con cualquier otra cosa, se pregunta.
const DE_LANZAMIENTO = ' ¿Cuál es el alcance, la altura máxima y el tiempo de vuelo?';
// Tiene que ser un tiro de verdad: una rampa o un rayo de luz también tienen ángulo.
const ES_TIRO = /\b(?:lanz|tir[aeo]|arroj|dispar|pate|chut|proyectil|parabol|oblicu|pelota|bala\b|flecha|jabalina|piedra|manguera)|^(?:v0?|velocidad(?: inicial)?|angulo|theta|θ|grados|con|de|y|ha|a|[=:,;. ]|[VG]\d)+$/, NO_ES_TIRO = /rampa|\bplano|inclinad|cuesta|pendiente|cuerda|fuerza|empuj|arrastr|\bluz\b|\brayo|onda|\bgir|vuelta/;
const ES_CONSULTA = /\?|\b(?:calcul|hall[ea]|determin|encontr|encuentr|averig|obten|indi[cq]|resuelv|expres|senal[ea]|identifi|estim[ea]|deduz)\w*|\b(?:por ?que|que es|que son|que pasa|que significa|como|cual|explic\w+|defin\w+|diferencia|ejemplos?|verdad|mba'?e\w*|grafic\w+|dibuj\w+|simul\w+|compar\w+|3d|ejercicio)\b/;
// Forma de nombrarla, pregunta para el motor, letra del dato, y cómo se dice.
const NOMBRADAS = [
  [/\b(?:torque|momento)\b/, 'Cuál es el momento de la fuerza', 'B', 'el momento', 'momento'], [/\baceleracion\b/, 'Cuál es la aceleración', 'A', 'la aceleración', 'aceleración'],
  [/\b(?:velocidad|rapidez)\b/, 'Cuál es la velocidad', 'V', 'la velocidad', 'velocidad'], [/\bdistancia\b/, 'Cuál es la distancia', 'L', 'la distancia', 'distancia'], [/\btiempo\b/, 'Cuál es el tiempo', 'T', 'el tiempo', 'tiempo'],
  [/\bfuerza\b/, 'Cuál es la fuerza', 'F', 'la fuerza', 'fuerza'], [/\bpeso\b/, 'Cuál es el peso', 'F', 'el peso', 'peso'], [/\bmasa\b/, 'Cuál es la masa', 'M', 'la masa', 'masa'], [/\bpresion\b/, 'Cuál es la presión', 'Q', 'la presión', 'presión'],
  [/\btrabajo\b/, 'Cuál es el trabajo', 'E', 'el trabajo', 'trabajo'], [/\bpotencia\b/, 'Cuál es la potencia', 'P', 'la potencia', 'potencia'], [/\benergia cinetica\b/, 'Cuál es la energía cinética', 'E', 'la energía cinética', 'energía cinética'], [/\benergia potencial\b/, 'Cuál es la energía potencial', 'E', 'la energía potencial', 'energía potencial'],
  [/\bdensidad\b/, 'Cuál es la densidad', 'D', 'la densidad', 'densidad'], [/\bfrecuencia\b/, 'Cuál es la frecuencia', 'H', 'la frecuencia', 'frecuencia'], [/\b(?:corriente|intensidad)\b/, 'Cuál es la corriente', 'I', 'la corriente', 'corriente'], [/\b(?:voltaje|tension)\b/, 'Cuál es el voltaje', 'Y', 'el voltaje', 'voltaje'],
  [/\b(?:en serie|en paralelo)\b/, 'Cuál es la resistencia equivalente', 'W', 'una conexión de resistencias: la equivalente', 'resistencia equivalente'],
];
function sinPregunta(mensaje, l, lang, presentar, salida) {
  const datos = l.datos.filter(q => q.dim && !q.ruido);
  if (datos.length < 2 || ES_CONSULTA.test(l.t)) return null;
  if (l.de('V').length === 1 && l.de('G').length === 1 && ES_TIRO.test(l.s) && !NO_ES_TIRO.test(l.s)) {
    const r = resolverLectura(leerMensaje(mensaje.replace(/[\s.]*$/, '.') + DE_LANZAMIENTO));
    if (r.estado === 'resuelto') return salida({ estado: 'resuelto', r, message: `${lang === 'es' ? 'No me dijiste qué te piden, así que busqué el alcance, la altura máxima y el tiempo de vuelo.' : 'Nderehechaukái mba’épa ojejerure, upévare aheka alcance, altura máxima ha tiempo de vuelo.'} ${escribir(r, lang, presentar(r.c.tema))}` });
  }
  // «torque F = 20 N, brazo 0,3 m»: nombra una sola magnitud sin darle valor.
  const nombradas = NOMBRADAS.filter(([re, , letra]) => re.test(l.t) && !l.de(letra).length);
  if (nombradas.length === 1) {
    const [, pregunta, , es, gn] = nombradas[0], r = resolverLectura(leerMensaje(`${mensaje.replace(/[\s.]*$/, '.')} ¿${pregunta}?`));
    if (r.estado === 'resuelto') return salida({ estado: 'resuelto', r, message: `${lang === 'es' ? `No me dijiste qué te piden. Nombraste ${es}, así que busqué eso.` : `Nderehechaukái mba’épa ojejerure. Renombra ${gn}, upévare aheka upéva.`} ${escribir(r, lang, presentar(r.c.tema))}` });
  }
  const leidos = datos.map(q => conUnidad(q.valor, q.unidad)).join(', ');
  return salida({ estado: 'sin-pregunta', message: lang === 'es' ? `Leí estos datos: ${leidos}. ¿Qué te piden calcular? Escribime la pregunta y lo resolvemos.` : `Amoñe’ẽ ko’ã dato: ${leidos}. ¿Mba’épa ojejerure recalcula hag̃ua? Ehai chéve porandu ha jaresolve.` });
}

// «¿Está bien que sea 21 m?», «¿es cierto que tarda 5 s?»: es su resultado, dicho de otra
// forma. Solo si el mensaje termina ahí: «¿es verdad que la luz…?» es otra pregunta.
const ES_ASI = /[,;:]?\s*¿?\s*(?:est[aá]r?[ií]?a?\s+bien|es\s+(?:correcto|cierto|verdad|posible)|puede\s+ser)\s+(?:que|si)\s+(?:(?:me|le|nos|te)\s+)?(?:sean?|es|son|den?|dan?|salg?an?|salen?|tard[ae]n?|recorr[ae]n?|llegu?[ae]n?|sub[ae]n?|baj[ae]n?|ca(?:e|en|iga|igan)|pes[ae]n?|mid[ae]n?|qued[ae]n?|val(?:e|en|ga|gan)|ha(?:ce|cen|ga|gan))\s+((?:(?:a|de|en|como|unos|unas|casi|solo)\s+)*[-−]?\d[^¿?]{0,28}?)\s*(?:\?|$)\s*$/i;
const comoResultado = mensaje => mensaje.replace(ES_ASI, (todo, valor) => `, me dio ${valor}, ¿está bien?`);

/** Compara lo que da el motor con la respuesta que trae el ejercicio («Rta: 5 m/s²»). */
function notaDelLibro(l, r) {
  const suyas = l.traida?.filter(q => r.c.resultados.some(x => q.letra === leerMensaje(`1 ${x.unidad}`).datos[0]?.letra));
  if (!suyas?.length) return;
  const da = (q, c, justo = true) => c.resultados.some(x => { const ok = coincide(q, x.valor, x); return ok && (ok.justo || !justo); }), dicen = suyas.map(q => conUnidad(q.valor, q.unidad, 4)).join(', '), nota = (es, gn) => { r.c.notas.push([es, gn]); };
  if (suyas.every(q => da(q, r.c))) return nota(`Coincide con la respuesta que trae tu ejercicio: ${dicen}.`, `Ojoaju nde ejercicio ñembohovái ndive: ${dicen}.`);
  const diez = resolverLectura(Object.assign(leerMensaje(`${l.t} usa g = 10 m/s2`), { pide: l.pide }));
  if (diez.estado === 'resuelto' && suyas.every(q => da(q, diez.c))) return nota(`Tu ejercicio trae ${dicen}: eso sale usando g = 10 m/s². Fijate cuál te pide tu profe.`, `Nde ejercicio he’i ${dicen}: upéva osẽ reipurúramo g = 10 m/s². Ehecha mávapa ojerure nde mbo’ehára.`);
  if (suyas.every(q => da(q, r.c, false))) return nota(`Tu ejercicio trae ${dicen}: es casi lo mismo. La diferencia puede venir de redondear en el medio.`, `Nde ejercicio he’i ${dicen}: haimete peteĩchaite. Ikatu iñambue oñeredondeáre mbytépe.`);
  return nota(`Ojo: tu ejercicio trae otra respuesta (${dicen}). Fijate si los datos están bien copiados. Si están bien, mostrale las dos cuentas a tu profe: a veces la respuesta del libro tiene un error.`, `Ema’ẽ porã: nde ejercicio oguereko ambue ñembohovái (${dicen}). Ehecha umi dato ojekopia porãpa. Oĩ porãramo, ehechauka mokõive cuenta nde mbo’ehárape: sapy’ánte libro ñembohovái ojavy.`);
}

const SIN_RESOLVER = new Set(['falta', 'duda', 'nose', 'sin-pregunta']);
const PIDE_ALGO = /\?|\b(?:cuant[oa]s?|cual(?:es)?|que|tirame|sacame|decime|dame|hallame|halla|calcul\w+|contame|resolv\w+|mboy|mba'?e\w*|ere|eme'e)\b/;

/**
 * `presentar(temaId)` → { nombre, cita }. Devuelve null si el mensaje no es un
 * problema ni sigue a uno, o { message, estado, tema, widget }.
 */
export function respuestaDelMotor(texto, lang, presentar, history = []) {
  const mensaje = comoResultado(confirmado(texto, history) ?? String(texto ?? '').slice(0, 2000));
  // `releer`: el motor no pudo con el enunciado tal como está escrito. Lo que dice
  // es cierto, pero si hay conexión la IA puede leerlo de nuevo.
  const salida = x => ({ message: x.message, estado: x.estado, ...(x.sigue ? { sigue: true, ajeno: x.ajeno } : {}), releer: x.releer ?? (SIN_RESOLVER.has(x.estado) && l.datos.length > 0 && PIDE_ALGO.test(l.t)), tema: x.r?.c?.tema ?? x.r?.tema ?? null, widget: x.r?.c && x.estado === 'resuelto' ? cuadernoDeLanzamiento(x.r, lang, presentar(x.r.c.tema).nombre) : null, motor: x.r ?? null });
  const l = leerMensaje(mensaje), revisado = revisar(mensaje, conversacion(history), lang, presentar);
  if (revisado) return salida(revisado);
  // Contestó el dato que se le había pedido: se completa ese problema.
  const pendiente = conversacion(history), completo = pendiente?.reciente ? contestaElDato(pendiente, mensaje) : null;
  if (completo?.aviso) return salida({ estado: 'duda', message: completo.aviso[lang === 'es' ? 0 : 1] });
  if (completo) {
    const listo = completo.r.estado === 'resuelto';
    return salida({ estado: completo.r.estado, r: completo.r, message: listo ? `${lang === 'es' ? 'Con ese dato ya se puede.' : 'Upe dato reheve ikatúma.'} ${escribir(completo.r, lang, presentar(completo.r.c.tema))}` : `${lang === 'es' ? 'Anotado.' : 'Amoĩma.'} ${avisar(completo.r, lang)}` });
  }
  const r = resolverLectura(l);
  if (r.estado === 'resuelto' && (esProblema(l) || r.c.conversion || r.c.pregunta)) { notaDelLibro(l, r); return salida({ estado: 'resuelto', r, message: escribir(r, lang, presentar(r.c.tema)) }); }
  const sigue = seguir(mensaje, conversacion(history), lang, presentar);
  if (sigue) return salida(sigue);
  if (!l.pide.length) return sinPregunta(mensaje, l, lang, presentar, salida);
  // «¿Con qué velocidad llega algo que cae de un edificio?»: sin ningún número, pero se sabe qué falta.
  if (r.implicito && !l.datos.length) return salida({ estado: 'falta', r, message: avisar(r, lang), releer: true });
  if (r.estado === 'nada' || !esProblema(l)) return null;
  return salida({ estado: r.estado, r, message: avisar(r, lang) });
}
