// La charla alrededor de un problema: «me dio 28, ¿está bien?», «¿y en la
// Luna?», «la masa era 5, no 10», «no entendí el paso 2». Nada se contesta de
// memoria: se rehace el problema con el cambio y lo comprueba el motor.
import { completar } from './completar.js';
import { evaluar } from './cuentas.js';
import { RELOJ } from './curvas.js';
import { liquido } from './fluidos.js';
import { leer, resolverLectura, unidadesPedidas } from './index.js';
import { PLANETAS, pedidos } from './leer.js';
import { ver } from './nucleo.js';
import { leerUnidad, limpiar, unidadPorNombre } from './numeros.js';
import { avisar, conUnidad, escribir } from './texto.js';

const MAGNITUD = '(?:energia|trabajo|velocidad|rapidez|aceleracion|fuerza|peso|masa|presion|potencia|momento|torque|altura|distancia|alcance|tiempo|frecuencia|periodo|tension|resultante|rozamiento|desaceleracion|angulo|reaccion(?:es)?|normal|radio|area)';
const DE_ENTRADA = new RegExp(`^(?:profe,? |hola,? )?(?:calculo (?:de|del) |hallar )?(?:la |el |mi )?${MAGNITUD}\\b`);

const unidadDe = u => (u ? unidadPorNombre(u) ?? leerUnidad(limpiar(u)) : null);
/** Un resultado, en la unidad base. Las temperaturas ya están en °C: no se multiplican. */
const enBase = (valor, u) => (typeof u?.factor === 'number' ? valor * u.factor : valor);
/** ¿Trae al menos una magnitud y pide algo? */
export const esProblema = l => l.pide.length > 0 && (l.datos.some(q => q.dim && !q.ruido) || RELOJ.test(l.s));

// «… ¿Qué distancia recorre? Rta: 200 m»: la respuesta que trae el libro no es un dato.
const RTA = /([?.)\]!;\n]\s*|[([]\s*)(r(?:p?ta|sta|esp(?:uesta)?s?|esultado)?|sol(?:uci[oó]n)?)(\s*[.)]?\s*[:=]|[.)])\s*([^¿?]{1,90})$/i;
const DE_LARGO = /distancia|altura|alcance|desplaz|radio|largo|longitud|brazo|profundidad|posicion|resistencia|^[dhx]$/;
function sinLaDelLibro(texto) {
  const m = RTA.exec(texto), antes = m && texto.slice(0, m.index + (/[([]/.test(m[1]) ? 0 : m[1].length));
  if (!m || !/\d/.test(m[4]) || !/[?¿]|\b(?:calcul|hall|determin|encontr|averigu|obten)/i.test(antes)) return null;
  const l = leer(antes), traida = leer(m[4]).datos.filter(q => !q.ruido && q.dim);
  // «R = 5 Ω» y «r: 2 m» también son una resistencia y un radio.
  if (/^r$/i.test(m[2]) && (m[3].includes('=') || traida.some(q => 'LO'.includes(q.letra))) && !l.pide.some(p => DE_LARGO.test(p.que))) return null;
  return traida.length && l.datos.length ? Object.assign(l, { traida }) : null;
}

/** Lee un mensaje; «energía cinética de 4 kg a 6 m/s» también es una pregunta. */
export function leerMensaje(mensaje) {
  // «¿Y otro auto a 40 m/s?»: es uno solo. El otro es el del problema de antes.
  const texto = String(mensaje ?? '').replace(/^(\s*¿?\s*(?:y|ha|e)\s+)(otro|otra|ambue)(?=\s)/i, (m, y, otro) => y + { otro: 'un', otra: 'una', ambue: 'peteĩ' }[otro.toLowerCase()]), l = sinLaDelLibro(texto) ?? leer(texto);
  if (!l.pide.length && l.datos.length && DE_ENTRADA.test(l.t)) l.pide = pedidos(`¿cual es ${l.s.replace(/[¿?]/g, '')}?`);
  return l;
}

/** Resultados de un enunciado, como «19,6 m», o null si el motor no lo resuelve. */
export function resolverProblema(texto) {
  const r = resolverLectura(leerMensaje(texto));
  return r.estado === 'resuelto' ? r.c.resultados.map(x => `${ver(x.valor)} ${x.unidad}`.trim()) : null;
}

const LETRA_DE = [[/velocidad|rapidez|rapido/, 'V'], [/aceleracion/, 'A'], [/\bmasa\b|\bpesa\b|\bpiedra\b|\bcaja\b/, 'M'], [/fuerza|empuj|\bpeso\b/, 'F'], [/distancia|altura|largo|radio|profundidad|brazo/, 'L'], [/tiempo|segundos|tarda|dura/, 'T'], [/angulo|grados|inclinacion/, 'G'], [/\barea\b|superficie/, 'S'], [/frecuencia/, 'H']];
const letraDe = texto => LETRA_DE.find(([re]) => re.test(texto))?.[1] ?? null;
const DIM_DE = Object.fromEntries([['V', 'm/s'], ['A', 'm/s²'], ['M', 'kg'], ['F', 'N'], ['L', 'm'], ['T', 's'], ['P', 'W'], ['E', 'J'], ['Q', 'Pa']].map(([letra, u]) => [letra, unidadDe(u)?.dim]));
const VECES = [[/\bdoble\b|duplic/, 2], [/\bmitad\b/, 0.5], [/\btriple\b|triplic/, 3], [/cuadruple/, 4], [/\btercio\b|tercera parte/, 1 / 3], [/cuarta parte/, 0.25]];
const ROLES = ['inicial', 'final', 'primer', 'segund', 'chic', 'grande', 'menor', 'mayor', 'rozamiento'];
const INTERROGA = '(?:cual|cuales|cuanto|cuanta|cuantos|cuantas|que (?:velocidad|rapidez|aceleracion|fuerza|distancia|altura|tiempo|energia|trabajo|potencia|presion|peso|masa|tension|momento)|mbovy|mboy|calcul\\w+|hall\\w+|determin\\w+)';
/** El enunciado sin la pregunta vieja, salvo que la pregunta traiga datos. */
const sinPregunta = s => s.replace(/¿[^?]*\?/g, m => (/[A-ZÑ]\d/.test(m) ? m : ' ')).replace(new RegExp(`(?:^|[,.;:]) ?(?:y |en |a |con |de |desde |hasta |por )?${INTERROGA}\\b[^.?;]*\\??`, 'g'), m => (/[A-ZÑ]\d/.test(m) ? m : '. ')).replace(/\s+/g, ' ');
// «¿En cuánto tiempo se detiene?» también cuenta que se detiene: si se cambia la pregunta, eso queda.
const SE_DETIENE = /\bse (?:detiene|para)\b|\b(?:detenerse|pararse|frenar del todo)\b/;
const sinLaPregunta = s => { const resto = sinPregunta(s); return SE_DETIENE.test(s) && !SE_DETIENE.test(resto) ? `${resto.replace(/[\s.]*$/, '')} hasta que se detiene. ` : resto; };
// El jopara llega con el verbo ya traducido («osẽ chéve» → «sale cheve»), pero no lo demás.
const ESTA_BIEN_GN = "(?:oi ?vai|oi ?pora|ipora|upeicha|anete|ajepa|ajapo ?pora|ajavy|ajejavy)(?:-?(?:pa|piko|pio|po))?(?: (?:piko|pio|pa))?";
const LIQUIDO = /\b(?:agua (?:de|del) mar|agua salada|agua(?: dulce)?|mercurio|aceite|alcohol|nafta|leche|miel)\b/;
const CONTRARIOS = /sentidos? (?:contrarios?|opuestos?)|direccion(?:es)? opuestas?/, IGUALES = /(?:del|en el|en|con)? ?(?:un )?mismo sentido|misma direccion y sentido/;
const NO_SE = ['ese cambio modifica el problema y no quiero suponer de más: escribímelo entero con los datos nuevos', 'upe cambio omoambue problema ha ndaipotái asuponeve: ehai chéve opaite, umi dato pyahu reheve'];

const CONSULTA = new RegExp(`\\b(?:${INTERROGA}|donde)\\b`), ABRE = new RegExp(`^(?:el|la|los|las|su) (?:\\w+ )?${MAGNITUD}\\b(?! (?:\\w+ )?(?:es|era|eran|son|fue|fuera|vale|mide)\\b)`);
/** Aplica un mensaje corto sobre la lectura anterior. { l } | { aviso } | null */
function cambiar(l, m) {
  let hubo = false, datosNuevos = false;
  const t = m.t, esaMagnitud = /\b(?:con|a) es[ae] (?:misma )?(velocidad|rapidez|fuerza|aceleracion|presion)\b/.exec(t);
  if (esaMagnitud && m.datos.some(q => q.dim)) {
    const r = resolverLectura(l), x = r.estado === 'resuelto' ? r.c.resultados.find(y => (letraDe(y.que[0]) ?? '') === letraDe(esaMagnitud[1])) : null;
    if (!x) return { aviso: NO_SE };
    const nombre = /velocidad|rapidez/.test(esaMagnitud[1]) ? 'va a velocidad constante de' : `tiene una ${esaMagnitud[1]} de`;
    return { l: leerMensaje(`${nombre} ${String(x.valor).replace('.', ',')} ${x.unidad}. ¿${t.replace(/^(?:y|ha) /, '').replace(esaMagnitud[0], '')}`), nuevo: true };
  }
  // «… ¿y una moto que recorre la misma distancia a 25 m/s?»: otro cuerpo con un dato del problema de antes.
  const misma = /\b(?:la|el) mism[oa] (distancia|altura|velocidad|rapidez|tiempo|fuerza|masa|aceleracion|presion|potencia|energia|radio)\b/.exec(t);
  if (misma && esProblema(m) && otroCuerpo(m, l, true)) {
    const letra = { potencia: 'P', energia: 'E', presion: 'Q', radio: 'L' }[misma[1]] ?? letraDe(misma[1]), r = resolverLectura(l);
    const hay = [...l.de(letra), ...(r.estado === 'resuelto' ? r.c.resultados.filter(x => x.unidad && unidadDe(x.unidad)?.dim === DIM_DE[letra]) : [])];
    if (hay.length !== 1) return { aviso: NO_SE };
    const cuanto = `${String(hay[0].valor).replace('.', ',')} ${hay[0].unidad}`;
    return { l: leerMensaje(t.replace(/^¿? ?(?:y|ha) /, '').replace(misma[0], /distancia|tiempo/.test(misma[1]) ? cuanto : `una ${misma[1]} de ${cuanto}`)), nuevo: true };
  }
  const planeta = PLANETAS.find(p => p.re.test(t) && p.id !== 'mercurio');
  if (planeta && l.planeta !== planeta) {
    const qg = l.de('A').find(q => /\bg ?(?:=|de|es)? ?$|gravedad(?: \w+){0,3} $/.test(l.antes(q)));
    if (qg) Object.assign(qg, { valor: planeta.g, si: planeta.g, unidad: 'm/s²' });
    l.planeta = planeta; hubo = true;
  }
  // «¿y si fuera en mercurio?»: el mismo pozo con otro líquido. La densidad de antes ya no vale.
  const otro = LIQUIDO.exec(t.replace(/-?pe\b/g, ''))?.[0];
  if (otro && liquido(l) && !m.datos.length && LIQUIDO.exec(l.s)?.[0] !== otro) {
    for (const q of l.de('D')) l.quitar(q);
    l.retocar(s => (LIQUIDO.test(s) ? s.replace(LIQUIDO, otro) : `${s.replace(/[.\s]*$/, '')} en ${otro}. `)); l.planeta = l.planeta?.id === 'mercurio' ? null : l.planeta; hubo = true;
  }
  const veces = VECES.find(([re]) => re.test(t));
  if (veces) {
    const letra = letraDe(t), xs = letra ? l.de(letra) : [];
    if (xs.length !== 1) return { aviso: NO_SE };
    Object.assign(xs[0], { valor: xs[0].valor * veces[1], si: xs[0].si * veces[1], compuesta: undefined }); hubo = true;
  }
  const conRozamiento = /rozamiento|friccion|\broce\b/.test(t);
  if (conRozamiento && m.datos.length && /\(liso\)/.test(l.s)) l.retocar(s => s.replace(/\(liso\)/g, ' '));
  if (CONTRARIOS.test(t)) { l.retocar(s => (IGUALES.test(s) ? s.replace(IGUALES, ' en sentidos opuestos') : `${s} en sentidos opuestos.`)); hubo = true; }
  else if (IGUALES.test(t)) { l.retocar(s => (CONTRARIOS.test(s) ? s.replace(CONTRARIOS, 'mismo sentido') : `${s} en el mismo sentido.`)); hubo = true; }
  if (/\bhorizontal(?:mente)?\b/.test(t) && !m.datos.length && l.de('G').length === 1) { const [q] = l.de('G'); l.quitar(q, ' horizontalmente '); hubo = true; }
  if (/en el (?:medio|centro)\b|en la mitad/.test(t) && !m.datos.length) { const xs = l.de('L').filter(q => !/^ de (?:largo|longitud)/.test(l.despues(q)) && !/(?:palo|viga|barra|tabla|tablon|mide|largo)(?: \w+){0,3} (?:de )?$/.test(l.antes(q))); if (xs.length !== 1) return { aviso: NO_SE }; l.quitar(xs[0], ' justo en el medio '); hubo = true; }
  // Datos del mensaje: reemplazan al que había o se agregan.
  const viejos = m.datos.filter(q => /\b(?:no|en vez de|en lugar de)(?: de| eran?| es)? $/.test(m.antes(q, 16))), agregar = [];
  for (const q of m.datos) {
    if (viejos.includes(q) || q.ruido) continue;
    const cerca = `${m.antes(q, 40)}`, letra = q.dim ? q.letra : letraDe(cerca) ?? letraDe(t);
    if (!letra || letra === 'X') return q.dim ? null : { aviso: NO_SE };
    const xs = l.de(letra), nuevoRol = conRozamiento && letra === 'F' && !xs.some(x => /rozamiento|friccion|roce/.test(l.antes(x)));
    if (!xs.length || nuevoRol) { if (!q.dim) return { aviso: NO_SE }; agregar.push(q); continue; }
    let x = xs.length === 1 ? xs[0] : null;
    if (!x && viejos.length) { const v = viejos[0]; x = xs.find(y => Math.abs(y.valor - v.valor) < 1e-9 || (v.dim && Math.abs(y.si - v.si) < 1e-9)) ?? null; }
    if (!x) { const n = /\b([a-z]\d)(?: \w+){0,2} ?=? ?$/.exec(cerca)?.[1]; x = n ? xs.find(y => new RegExp(`\\b${n} ?(?:=|es|de)? ?$`).test(l.antes(y))) ?? null : null; }
    if (!x) { const rol = ROLES.find(w => cerca.includes(w) || m.despues(q, 25).includes(w)); const con = rol ? xs.filter(y => l.antes(y, 40).includes(rol) || l.despues(y, 20).includes(rol)) : []; x = con.length === 1 ? con[0] : null; }
    if (!x) return { aviso: ['hay más de un dato de ese tipo: decime cuál cambia', 'oĩ hetave dato upeichagua: ere máva oñemoambue'] };
    Object.assign(x, q.dim ? { valor: q.valor, si: q.si, unidad: q.unidad, compuesta: q.compuesta } : { valor: q.valor, si: q.valor * (x.valor ? x.si / x.valor : 1), compuesta: undefined }); hubo = true;
  }
  // Lo que se pregunta ahora.
  const limpio = m.s.replace(/^(?:¿ ?)?(?:(?:y|ha|e|pero|entonces|ahora|bueno|ok|si|a ver),? )+/, '').replace(/[¿?]/g, '').trim();
  // «¿y si la masa fuera el doble?» cambia un dato: no pregunta por la masa.
  let pregunta = CONSULTA.test(limpio) && m.pide.length ? limpio : ABRE.test(limpio) ? `cual es ${limpio.replace(/,? (?:cuant[oa]|cual) (?:es|seria|sera|da|vale)$/, '')}` : null;
  if (agregar.length && !pregunta && !/^(?:¿ ?)?(?:(?:y|ha|e|pero|entonces|bueno),? )?(?:si|con|ahora)\b/.test(t)) return { aviso: NO_SE };
  if (agregar.length) { const extra = l.sumar(m, agregar, limpio); if (pregunta) pregunta = extra; hubo = true; datosNuevos = true; }
  if (pregunta) {
    const pide = pedidos(`¿${pregunta}?`);
    if (!pide.length) return hubo ? { l } : null;
    if (!datosNuevos) l.retocar(s => `${sinLaPregunta(s)} ¿${pregunta}?`); else l.retocar(s => sinLaPregunta(s));
    l.pide = pide; hubo = true;
  }
  return hubo ? { l, soloPregunta: Boolean(pregunta) && !datosNuevos } : null;
}

// «… ¿y un camión que frena en 6 s?», después de un auto: es otro problema. Su velocidad no es la del auto.
const CUERPO = '(?:auto|coche|camion|camioneta|colectivo|omnibus|moto|bici|tren|avion|barco|lancha|carro|carrito|carretilla|persona|senor|senora|chico|chica|nino|nina|atleta|ciclista|corredor|piedra|pelota|caja|cajon|bloque|bola|esfera|objeto|cuerpo|bala|proyectil|ladrillo|maceta|ascensor|grua|motor|bomba|resorte|barra|palanca|subibaja|prensa|pileta|tanque)';
const otroCuerpo = (m, l, conLoMismo = false) => { const x = new RegExp(`\\b(?:un|una|otr[oa]) (${CUERPO})`).exec(m.t); return Boolean(x) && !new RegExp(`\\b${x[1]}`).test(l.s) && (conLoMismo || !/\bmism[oa]s?\b|\bes[aeo]s?\b|\bigual(?:es)?\b/.test(m.t)); };
// «¿y si fuera de noche?»: un cambio que no se entendió. Lo que venga después ya no se sabe sobre qué es.
const SUPONE = /^(?:¿ ?)?(?:(?:y|ha|pero|entonces|ahora),? )?(?:si|en|con|sin)\b(?! (?:no (?:entiend|entend|me sale|se)|por favor|porfa|gracias|es[oa]\b|serio|duda))/;

const TUTOR = new Set(['tutor', 'assistant', 'model', 'bot', 'system']);
const SIGUE = /^(?:¿ ?)?(?:y|e|ha|pero|o|entonces|ahora|no|nde|a+h+|ay|uy|ups|perdon|disculp\w*|me equivoque|con|en|eso|esa|ese|si|a ver|ok|dale|bueno|pasa\w*|la|el|las|los|son|es|era|eran|fue|cuant[oa]s?|hasta|desde|que|cual|a que|tiene|mide|pesa)\b/;
const esCorto = l => l.t.split(' ').length <= 28;

// Un enunciado que el tutor leyó en una foto o reescribió para entenderlo es del
// estudiante, aunque lo haya escrito el tutor.
const CITADO = /(?:Leí esto en tu foto|Kóva amoñe’ẽ nde ta’ãngápe|Entendí esto|Kóva aikũmby): «([^»]+)»/;
const textoDe = x => { const texto = x?.text ?? x?.message ?? x?.content; return typeof texto === 'string' ? texto : ''; };
const loSuyo = x => (TUTOR.has(x?.role) ? CITADO.exec(textoDe(x))?.[1] ?? null : textoDe(x));

/** El enunciado que el tutor pidió confirmar en su último mensaje, si contestan que sí. */
const SI = /^(?:si+|sip|see|dale|ok\w*|correcto|exacto|eso|eso es|asi es|asi nomas|es asi|esta bien|ta bien|tal cual|perfecto|claro|he+|heẽ|upeicha|upeichaite|(?:oi )?pora|ne'?i)(?:[ ,.!]+(?:si|esta bien|ta bien|eso|es asi|asi es|asi|profe|dale|gracias|resolvelo|hacelo|por favor|porfa|upeicha|pora))*[ .!]*$/;
export function confirmado(texto, history) {
  const ultimo = (Array.isArray(history) ? history : []).at(-1);
  if (!TUTOR.has(ultimo?.role) || !/¿(?:Es así|Upéichapa)\?/.test(textoDe(ultimo))) return null;
  return SI.test(leerMensaje(texto).t.trim()) ? CITADO.exec(textoDe(ultimo))?.[1] ?? null : null;
}

/** Vuelve a pasar los mensajes anteriores y devuelve el problema en curso. */
export function conversacion(history) {
  const textos = (Array.isArray(history) ? history : []).map(loSuyo).filter(x => typeof x === 'string' && x.trim()).slice(-8);
  let l = null, visto = -1;
  for (const [i, texto] of textos.entries()) {
    const m = leerMensaje(texto);
    // La respuesta a «me falta tal dato» completa el problema que estaba a medias.
    const c = l && visto === i - 1 ? contestaElDato(l, texto) : null;
    if (c?.l) { l = c.l; visto = i; continue; }
    if (c) { if (c.numero !== undefined) l.numero = c.numero; visto = i; continue; }
    if (l && suelto(m, l)) { visto = i; continue; }
    if (dicho(m)) { const p = sinLoDicho(m, dicho(m)); if (p.datos.some(q => q.dim)) { l = p; visto = i; } continue; }
    if ((esProblema(m) && (!l || !SIGUE.test(m.t) || resolverLectura(m).estado === 'resuelto' || otroCuerpo(m, l))) || (m.datos.length && resolverLectura(m).c?.conversion)) { l = m; l.fuente = texto; visto = i; continue; }
    if (!l || !esCorto(m) || !SIGUE.test(m.t)) continue;
    const copia = cambiar(l, m);
    // Un cambio que no se pudo aplicar deja el problema a medias: no se sigue sobre eso.
    if (copia) visto = i;
    if (copia?.l) { l = copia.l; l.fuente = undefined; } else if (copia?.aviso || m.datos.some(q => q.dim) || SUPONE.test(m.t)) l.incompleta = true;
  }
  if (l) l.reciente = visto === textos.length - 1;
  return l;
}

/* ---------- «Me dio 28, ¿está bien?» ---------- */

const DIJO = /\b(?:(?:me|nos) (?:dio|da|sale|salio|quedo|queda|resulto|daba|salia)|(?:yo )?(?:puse|calcule|obtuve|saque|anote|respondi|conteste)|mi (?:resultado|respuesta)|segun mi cuenta|che (?:ase|hace)|(?:me|nos) sale|(?:che )?asa[ck]a|cheve (?:ose|sale|ome'?e)|(?:ose|sale|ome'?e) cheve|che (?:resultado|respuesta|cuenta)|ajapo(?: \w+){0,3} (?:y|ha) (?:ose|sale))\b/;
const ESTA_BIEN = new RegExp(`(?:\\b(?:esta|ta|es|va|sera|seria) (?:bien|correct[oa]|asi|verdad|mal)|\\b(?:bien|correct[oa]|verdad|cierto|no|${ESTA_BIEN_GN}))\\s*\\?+\\s*$|✅`);

const PREGUNTA = /\b(?:que|cual(?:es)?|cuant[oa]s?|mba'?e\w*|mboy)\b/;
const SIMBOLOS = { aceleracion: 'a', alcance: 'xrd', altura: 'hy', angulo: 'a', desplazamiento: 'dx', distancia: 'dxsl', energia: 'e', momento: 'mt', peso: 'pw', periodo: 't', rapidez: 'v', trabajo: 'wt' };
/**
 * «¿Qué fuerza hace, si a = 2 m/s²?»: el último número es un dato de la pregunta.
 * Es su resultado solo si el nombre que lleva al lado es el de lo que se pide.
 */
function nombraLoPedido(m, q) {
  const antes = m.t.slice(0, q.desde), frase = antes.split(/¿|[.!?]\s/).at(-1);
  if (!m.pide.length || !PREGUNTA.test(frase)) return true;
  const nombre = /(?<![a-z])(?!(?:si|con|donde|cuando|que|y|la|el|los|las|su|sus|de|del|un|una)\b)([a-zθωμρα]+)[\d_{}]*(?:\s+(?:(?!(?:si|con|donde|cuando|sabiendo)\b)[a-z]+\s+){0,3}(?:es|da|seria|son|sale)(?:\s+de)?|\s*=)\s*$/.exec(frase);
  if (!nombre || /\b(?:si|con|donde|cuando|sabiendo que)\s+(?:(?:el|la|su)\s+)?$/.test(frase.slice(0, nombre.index))) return false;
  return m.pide.some(({ que }) => { const [pedido] = que.split('-'); return nombre[1] === pedido || (nombre[1].length < 3 && (SIMBOLOS[pedido] ?? pedido[0]).includes(nombre[1][0])); });
}

// «Le puse 30 N a un bloque, ¿qué aceleración tiene?» cuenta el problema: ese número
// no es un resultado. Un resultado va pegado al verbo («me dio 30 N», «puse que la fuerza es 30 N»).
const NEXO = new RegExp(`^(?:[\\s:=,]|\\b(?:que|como|resultado|respuesta|la|el|los|las|lo|un|una|de|del|es|era|son|igual|casi|unos|unas|aprox\\w*|mas|o|menos|en|total|valor|final|inicial|me|dio|da|sale|cuenta|mi|por|para|[a-z]{1,2}|${MAGNITUD})\\b)*$`);
const DE_ALGO = /^\s*(?:al? (?:un|una|la|el|mi|los|las)?\b|de (?!(?:altura|distancia|velocidad|aceleracion|fuerza|energia|resultado|presion|trabajo|potencia|tiempo|masa|peso|alcance)\b)[a-z]|por |en (?:el|la|los) )/;
const cuentaElProblema = (m, d, q) => !ESTA_BIEN.test(m.t) && (m.pide.length > 0 || PREGUNTA.test(m.t.slice(q.hasta))) && (!NEXO.test(m.t.slice(d.index + d[0].length, Math.max(q.desde, d.index + d[0].length))) || DE_ALGO.test(m.t.slice(q.hasta)));

/** ¿Qué número dice haber obtenido? El dato o null. */
function dicho(m) {
  const qs = m.datos.filter(q => !q.ruido), d = DIJO.exec(m.t);
  if (!qs.length) return null;
  if (d) { const q = qs.find(x => x.desde >= d.index && x.desde - d.index < 110) ?? qs.filter(x => x.hasta <= d.index && d.index - x.hasta < 14).at(-1) ?? null; return q && cuentaElProblema(m, d, q) ? null : q; }
  if (ESTA_BIEN.test(m.t)) return qs.length > 1 ? qs.at(-1) : null;
  if (/^(?:no|nahaniri),? (?:es|da|son|seria|era)\b|\b(?:profe\w*|companer\w+|amig\w+|libro|chatgpt|internet) (?:me )?(?:dice|dijo|puso) que (?:es|son|da|seria)\b/.test(m.t)) return qs[0];
  const fin = qs.at(-1), cierre = m.t.slice(fin.hasta);
  if (qs.length > 1 && /^\s*[?.]*\s*$/.test(cierre) && (/\?/.test(cierre) || /\besta bien\b|verdad|correcto|cierto/.test(m.t)) && new RegExp(`(?:=|\\b${MAGNITUD}(?: \\w+){0,3} (?:es|da|seria|son|sale)(?: de)?)\\s*$`).test(m.t.slice(0, fin.desde)) && nombraLoPedido(m, fin)) return fin;
  // «energía potencial de 10 kg a 50 m: 4,9 kJ?»
  return qs.length > 1 && /:\s*$/.test(m.t.slice(0, qs.at(-1).desde)) && /^\s*\?+\s*$/.test(m.t.slice(qs.at(-1).hasta)) ? qs.at(-1) : null;
}

// «¿da 360 m?», «son 360 m, ¿no?», «360»: no dice «me dio», pero es su resultado.
const CASI = '(?:(?:como|unos|unas|cerca de|mas o menos|aproximadamente|aprox\\.?|casi|justo|de) )*', DA = "(?:da|dan|daria|dara|sale|salen|queda|son|es|seria|serian|sera|seran|puede ser|pueden ser|podria ser|ose|ha'e)";
const ANTES = `(?:(?:entonces|o sea|asi que|creo que|sera que|capaz que|capaz|osea|(?:esta|ta|es) (?:bien|correcto)(?: que| si)?|${ESTA_BIEN_GN})\\b,? ?)*(?:(?:(?:y|ha|no) )?${DA} )?${CASI}`;
const SOLO = new RegExp(`^[¿¡ ]*${ANTES}$`), AL_FINAL = new RegExp(`(?:[?.!]|¿) *¿? *${ANTES}$`), CIERRE = new RegExp(`^\\s*(?:,? ?¿? ?(?:no|verdad|cierto|pa|pio|piko|nio|po|si|metros|(?:esta|ta) bien|correcto|${ESTA_BIEN_GN})\\b)*\\s*[?.!]*\\s*$`);
function suelto(m, previo) {
  const qs = m.datos.filter(x => !x.ruido), q = qs.at(-1);
  if (!q || !CIERRE.test(m.t.slice(q.hasta))) return null;
  const antes = m.t.slice(0, q.desde), base = qs.length === 1 && SOLO.test(antes) ? previo : qs.length > 1 && m.pide.length && AL_FINAL.test(antes) ? leerMensaje(antes.slice(0, AL_FINAL.exec(antes).index + 1)) : null;
  const r = base && resolverLectura(base);
  if (r?.estado !== 'resuelto') return null;
  return !q.dim || r.c.resultados.some(x => x.unidad && unidadDe(x.unidad)?.dim === q.dim) ? { q, base } : null;
}

/** El problema sin la parte donde cuenta su resultado. */
function sinLoDicho(m, q) {
  const d = DIJO.exec(m.t);
  if (d && q.desde >= d.index && !m.datos.some(x => x.dim && x.hasta <= d.index) && m.datos.some(x => x.dim && x.desde > q.hasta)) return leerMensaje(m.t.slice(q.hasta));
  if (d && q.desde >= d.index) return leerMensaje(m.t.slice(0, d.index).replace(/[,;:]?\s*(?:y|a mi|yo|la|el|ha)?\s*$/, '.'));
  const antes = m.t.slice(0, q.desde).replace(/\s*(?:\b(?:son|es|da|seria|sera|tarda|recorre|cae|hace|a|v|f|p|t|d|h|m|w|e)|=|:|,)*\s*(?:=|:)?\s*$/, ''), despues = m.t.slice(q.hasta).replace(ESTA_BIEN, '').replace(DIJO, '');
  return leerMensaje(`${antes} ${despues}`.trim());
}

const POR_LETRA = {
  V: ['cual es la velocidad final', 'cual es la velocidad', 'con que velocidad llega al suelo', 'cual es la velocidad media'], L: ['que distancia recorre', 'desde que altura cae', 'cual es la altura maxima', 'cual es el alcance', 'a que distancia del pie cae', 'a que distancia se aplica la resultante'],
  T: ['cuanto tarda en llegar al suelo', 'cuanto tiempo tarda', 'cual es el periodo'], A: ['cual es la aceleracion', 'cual es la aceleracion centripeta'], F: ['cual es la fuerza', 'cual es el peso', 'cual es la fuerza de rozamiento', 'cual es la resultante'], M: ['cual es la masa'],
  E: ['cual es el trabajo', 'cual es la energia cinetica', 'cual es la energia potencial'], P: ['cual es la potencia'], Q: ['cual es la presion'], H: ['cual es la frecuencia'], W: ['cual es la velocidad angular'], B: ['cual es el momento'], G: ['cual es el angulo'], S: ['cual es el area'],
};

const relativo = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));
/** ¿Lo que escribió es ese valor, redondeado como corresponde? */
export function coincide(q, valor, x) {
  const base = x.unidad ? unidadDe(x.unidad) : null, real = q.dim ? enBase(valor, base) : valor, suyo = q.dim ? q.si : q.valor;
  const decimales = /,(\d+)/.exec(q.texto ?? '')?.[1].length ?? 0, medio = 0.5 * 10 ** -decimales * (q.dim && q.valor ? Math.abs(q.si / q.valor) : 1);
  const cifra = Math.min(medio * 1.01, 0.05 * Math.abs(real)), lejos = Math.abs(Math.abs(suyo) - Math.abs(real));
  // `justo`: el valor o su redondeo. Lo demás está cerca, pero no se puede decir que esté bien.
  return lejos <= Math.max(0.012 * Math.abs(real), cifra) ? { signo: suyo * real >= 0 || real === 0, exacto: lejos <= 0.004 * Math.abs(real), justo: lejos <= Math.max(0.004 * Math.abs(real), cifra) } : null;
}

/** Pista: qué cuenta equivocada da justo ese número. [es, gn] o null. */
function tropiezo(q, x, c) {
  const base = x.unidad ? unidadDe(x.unidad) : null, real = Math.abs(q.dim ? enBase(x.valor, base) : x.valor), suyo = Math.abs(q.dim ? q.si : q.valor), k = suyo / real, es = (a, b) => relativo(a, b) < 0.012;
  if (es(k, 3.6) || es(k, 1 / 3.6)) return ['parece que quedó un pasaje de km/h a m/s sin hacer (o hecho al revés): se divide por 3,6', 'ha’ete opytáva km/h guive m/s peve ñemoambue: oñemboja’o 3,6 rehe'];
  // 1,98 en vez de 19,8 es la coma corrida. Olvidarse de g deja otras cifras (salvo que g valga 10).
  const g = c.v.g ?? 9.8;
  if (relativo(k, g) < 0.006) return ['te quedó multiplicado por g una vez de más', 'reipuru g peteĩ jey hetave'];
  if (relativo(k, 1 / g) < 0.006) return [`parece que faltó multiplicar por g (${ver(g)} m/s²)${x.unidad === 'N' ? ': el peso no es lo mismo que la masa' : ''}`, `ha’ete ofaltáva multiplica g rehe (${ver(g)} m/s²)${x.unidad === 'N' ? ': peso ndaha’éi masa' : ''}`];
  if (es(k, 2)) return ['te dio justo el doble: fijate si la fórmula lleva un ½ o si hay que dividir por 2', 'ose ndéve el doble: ehecha fórmula oguerekópa ½ térã oñemboja’óva 2 rehe'];
  if (es(k, 0.5)) return ['te dio justo la mitad: fijate si se te metió un ½ de más', 'ose ndéve la mitad: ehecha reipurúpa ½ hetave'];
  if (es(suyo, real ** 2)) return ['te falta un paso: sacar la raíz cuadrada', 'ofalta peteĩ paso: raíz cuadrada'];
  if (es(suyo, 1 / real)) return ['la división quedó al revés', 'división opyta al revés'];
  const p = Math.log10(k); if (Math.abs(p) > 0.5 && Math.abs(p - Math.round(p)) < 0.005) return ['las cifras están bien, pero la coma o los ceros no: revisá el pasaje de unidades', 'umi cifra oĩ porã, ha katu coma térã umi cero nahániri: ehecha jey unidad ñemoambue'];
  // Probar la misma cuenta con un signo cambiado, con seno por coseno o dividiendo al revés.
  const ult = c.pasos.find(y => y.sim === x.sim), rhs = ult?.formula.split(' = ').slice(1).join(' = ');
  if (!rhs) return null;
  const probar = otro => { const n = evaluar(otro, c.v); return Number.isFinite(n) && relativo(q.dim ? enBase(Math.abs(n), base) : Math.abs(n), suyo) < 0.012; };
  if (/[+−]/.test(rhs) && probar(rhs.replace(/[+−]/g, s => (s === '+' ? '−' : '+')))) return ['parece un signo cambiado: fijate si eso suma o resta', 'ha’ete signo oñemoambuéva: ehecha ojoapýpa térã ojeipe’a'];
  if (/sen|cos/.test(rhs) && probar(rhs.replace(/sen|cos/g, s => (s === 'sen' ? 'cos' : 'sen')))) return ['parece que usaste seno donde va coseno (o al revés)', 'ha’ete reipurúva seno oĩháme coseno (térã al revés)'];
  if (/f_\{r\}|− /.test(rhs)) for (const s of Object.keys(c.v)) if (s !== '$trig' && rhs.includes(s) && probar(rhs.split(` − ${s}`).join(''))) return [`parece que no tuviste en cuenta ${s}`, `ha’ete nderereguerahái cuenta-pe ${s}`];
  if (/²/.test(rhs) && probar(rhs.replace(/²/g, ''))) return ['faltó elevar al cuadrado', 'ofalta eleva al cuadrado'];
  return null;
}

/** Revisa el resultado del estudiante contra el del motor. */
export function revisar(texto, previo, lang, presentar) {
  const m = leerMensaje(texto), fuerte = dicho(m), blando = fuerte ? null : suelto(m, previo), q = fuerte ?? blando?.q;
  if (!q) return null;
  const es = lang === 'es', L = par => (es ? par[0] : par[1]);
  let base = blando ? blando.base : sinLoDicho(m, q);
  if (!base.datos.some(x => x.dim)) { if (!previo) return DIJO.test(m.t) ? { estado: 'falta', message: es ? 'Para decirte si está bien necesito el problema: pasame el enunciado con sus datos y tu resultado, y lo comprobamos.' : 'Ha’e hag̃ua ndéve oĩ porãpa aikotevẽ problema: eme’ẽ chéve enunciado umi dato reheve ha nde resultado, ha jahecha.' } : null; base = previo; }
  const suya = base.pide, zona = m.t.slice(Math.max(0, q.desde - 60), q.hasta + 30), nombrada = new RegExp(`${MAGNITUD}(?: (?:cinetica|potencial|mecanica|maxima|final|inicial|media|centripeta|angular|tangencial|de rozamiento|del rozamiento))?`, 'g'), nombres = [...zona.matchAll(nombrada)].map(x => `cual es la ${x[0]}`);
  if (/\bcentripeta\b/.test(m.t) && !/fuerza|aceleracion/.test(m.t) && 'A'.includes(q.dim ? q.letra : 'A')) nombres.push('cual es la aceleracion centripeta');
  const intentos = blando && suya.length ? [suya] : [...(suya.length ? [suya] : []), ...nombres.reverse().map(x => pedidos(`¿${x}?`)), ...(q.dim ? POR_LETRA[q.letra] ?? [] : []).map(x => pedidos(`¿${x}?`))].filter(p => p.length);
  if (base.datos.length === 1) intentos.push([]);
  const posibles = []; let primero = null;
  for (const [i, pide] of intentos.entries()) {
    base.pide = pide;
    const r = resolverLectura(base); primero ??= r;
    if (r.estado !== 'resuelto') continue;
    for (const x of r.c.resultados) { const u = x.unidad ? unidadDe(x.unidad) : null; if (q.dim && u && u.dim !== q.dim && !(q.dim === 'torque' && u.dim === 'energia')) continue; posibles.push({ r: { ...r, l: { ...r.l, pide } }, x, seguro: i < (suya.length ? 1 : 0) + nombres.length }); }
  }
  base.pide = suya;
  if (!posibles.length) {
    if (!primero || primero.estado === 'nada' || blando) return null;
    const otraUnidad = primero.estado === 'resuelto' ? primero.c.resultados[0] : null;
    if (otraUnidad) return { estado: 'mal', message: `${es ? `Todavía no: lo que se pide se mide en ${otraUnidad.unidad}, y tu resultado está en ${q.unidad}. Mirá la fórmula:` : `Ne’ĩra: ojejeruréva oñemedi ${otraUnidad.unidad}-pe, ha nde resultado oĩ ${q.unidad}-pe. Ehecha fórmula:`}\n\n${escribir(primero, lang, presentar(primero.c.tema))}`, r: primero };
    return { estado: primero.estado, message: `${es ? 'No puedo decirte si está bien sin comprobarlo.' : 'Ndaikatúi ha’e ndéve oĩ porãpa acomproba’ỹre.'} ${avisar(primero, lang)}`, r: primero };
  }
  const pideSigno = /\bsigno|positiv|negativ/.test(base.t);
  const bien = posibles.map(p => ({ ...p, ok: coincide(q, p.x.valor, p.x) })).find(p => p.ok);
  const tuyo = q.dim ? `${ver(q.valor, 4)} ${q.unidad}` : ver(q.valor, 4);
  const conDiez = ({ r, x }) => {
    const d = resolverLectura(Object.assign(leerMensaje(`${base.t} usa g = 10 m/s2`), { pide: r.l.pide }));
    if (d.estado !== 'resuelto' || !d.c.resultados.some(y => y.sim === x.sim && Math.abs(y.valor - x.valor) > 1e-9 && coincide(q, y.valor, y)?.justo)) return null;
    return { estado: 'bien', r, message: es ? `Sí, está bien si usás g = 10 m/s². Con g = 9,8 da ${conUnidad(x.valor, x.unidad)}: fijate cuál te pide tu profe.` : `Heẽ, oĩ porã reipurúramo g = 10 m/s². g = 9,8 reheve ose ${conUnidad(x.valor, x.unidad)}: ehecha mávapa ojerure nde mbo’ehára.` };
  };
  if (bien && (bien.ok.signo || !pideSigno)) {
    const { r, x, ok } = bien, u = q.dim ? null : x.unidad, diez = ok.exacto ? null : conDiez(bien);
    if (diez) return diez;
    if (!ok.justo) {
      const p = r.c.pasos.find(y => y.sim === x.sim), cuenta = p ? ` ${p.formula} → ${p.reemplazo} = ${conUnidad(p.valor, p.unidad)}` : '';
      return { estado: 'casi', r, message: es
        ? `Casi: da ${x.sim} = ${conUnidad(x.valor, x.unidad)}, y tu ${tuyo} está muy cerca. Si redondeaste algún número en el medio, es por eso. Si no, compará tu cuenta con esta:${cuenta}`
        : `Haimete: osẽ ${x.sim} = ${conUnidad(x.valor, x.unidad)}, ha nde ${tuyo} oĩ hi’aguĩeterei. Reredondeáramo peteĩ número mbytépe, upévarente. Nahániriramo, embojoja nde cuenta kóva ndive:${cuenta}` };
    }
    const partes = [es ? `¡Sí, está bien! ${L(x.que).replace(/^./, c => c.toUpperCase())}: ${x.sim} = ${conUnidad(x.valor, x.unidad)}.` : `¡Heẽ, oĩ porã! ${L(x.que).replace(/^./, c => c.toUpperCase())}: ${x.sim} = ${conUnidad(x.valor, x.unidad)}.`];
    if (u) partes.push(es ? `Agregale la unidad: ${u}.` : `Emoĩ unidad: ${u}.`);
    if (!ok.exacto) partes.push(es ? 'Lo redondeaste, y está bien.' : 'Reredondea, ha oĩ porã.');
    if (!ok.signo) partes.push(es ? 'El signo menos solo dice para qué lado va.' : 'Signo menos he’i moõ gotyopa oho añónte.');
    const paso = r.c.pasos.find(y => y.sim === x.sim);
    if (paso) partes.push(`\n\n${es ? 'La cuenta' : 'Cuenta'}: ${paso.formula} → ${paso.reemplazo} = ${conUnidad(paso.valor, paso.unidad)}`);
    return { estado: 'bien', message: partes.join(' ').replace(' \n', '\n'), r };
  }
  const valores = [...new Set(posibles.map(p => ver(Math.abs(p.x.valor), 3)))];
  const elegido = posibles.find(p => p.seguro) ?? (valores.length === 1 ? posibles[0] : null);
  if (!elegido) return { estado: 'duda', message: es ? `Decime qué magnitud es tu ${tuyo} (por ejemplo, «la altura me dio ${tuyo}») y la comprobamos.` : `Ere chéve mba’e magnitud-pa nde ${tuyo} (techapyrã: «altura ose chéve ${tuyo}») ha jahecha.` };
  const diez = conDiez(elegido);
  if (diez) return diez;
  const pista = bien ? ['el número está bien, pero falta el signo: va en contra del sentido que tomaste como positivo', 'número oĩ porã, ha katu ofalta signo: oho rovái sentido positivo-gui'] : tropiezo(q, elegido.x, elegido.r.c);
  const { nombre, cita } = presentar(elegido.r.c.tema);
  return { estado: 'mal', r: elegido.r, message: `${es ? `Todavía no: no da ${tuyo}.` : `Ne’ĩra: ndaha’éi ${tuyo}.`}${pista ? ` ${es ? 'Una pista' : 'Peteĩ pista'}: ${L(pista)}.` : ''}\n\n${es ? 'Compará tu cuenta con esta:' : 'Embojoja nde cuenta kóva ndive:'}\n\n${escribir(elegido.r, lang, { nombre, cita })}` };
}

/* ---------- Seguir con el mismo problema ---------- */

const POR_QUE = [
  [/F(?:_\{n\})? \/ m/, ['La misma fuerza repartida en más masa acelera menos: por eso se divide por la masa. Sale de F = m · a, pasando la m para el otro lado.', 'Peteĩ fuerza hetave masa-pe oacelera sa’ive: upévare oñemboja’o masa rehe. Osẽ F = m · a-gui.']],
  [/^\S+ = d \/ t/, ['La velocidad dice cuántos metros hace en cada segundo: por eso se reparten los metros entre los segundos.', 'Velocidad he’i mboy metropa oho káda segundo-pe: upévare oñemboja’o metro segundo rehe.']],
  [/F(?:_\{\d\})? \/ A/, ['La fuerza se reparte en toda la superficie: a más superficie, menos presión.', 'Fuerza oñemboja’o superficie tuichakue: superficie tuichavévo, sa’ive presión.']],
  [/W \/ t/, ['La potencia dice cuánto trabajo se hace en cada segundo.', 'Potencia he’i mboy trabajopa ojejapo káda segundo-pe.']],
  [/v² \/ (?:r|2)|² \/ 2/, ['Viene de la fórmula: la velocidad pesa más porque va al cuadrado.', 'Ou fórmula-gui: velocidad ipohyive oĩgui al cuadrado.']],
];
function explicar(m, previo, lang) {
  const n = /\bpaso (\d+|uno|dos|tres|cuatro|cinco)\b|\b(primer|segundo|tercer|cuarto) paso\b/.exec(m.t), noEntiendo = /no (?:entend\w+|entiend\w+|comprend\w+|me sale|capto)|nantend\w+|emyesaka\w*|nda'?ikuaai|explica\w*(?: de nuevo| otra vez| mejor)|de donde (?:sale|salio)/.test(m.t), porque = /\bpor ?que\b|mba'?ere/.test(m.t);
  if ((!n && !noEntiendo && !porque) || m.datos.some(q => q.dim) || m.t.split(' ').length > 16) return null;
  const r = resolverLectura(previo);
  if (r.estado !== 'resuelto' || !r.c.pasos.length) return null;
  const es = lang === 'es', L = par => (es ? par[0] : par[1]), { pasos } = r.c, numero = n ? { uno: 1, primer: 1, dos: 2, segundo: 2, tres: 3, tercer: 3, cuatro: 4, cuarto: 4, cinco: 5 }[n[1] ?? n[2]] ?? Number(n[1]) : null;
  if (numero && !pasos[numero - 1] && pasos.length > 1) return { estado: 'explica', r, message: es ? `Este problema se resuelve en ${pasos.length} pasos. ¿Cuál querés que mire con vos?` : `Ko problema ojeresolve ${pasos.length} paso-pe. ¿Máva reipota jahecha?` };
  const divide = porque && /divid/.test(m.t), i = numero && pasos[numero - 1] ? numero - 1 : divide ? pasos.findIndex(p => p.formula.includes('/')) : pasos.length === 1 || porque ? pasos.length - 1 : 0;
  const p = pasos[Math.max(0, i)], razon = POR_QUE.find(([re]) => re.test(p.formula))?.[1];
  const nombres = Object.keys(r.c.v).filter(s => s !== '$trig' && p.formula.includes(s)).map(s => { const d = r.c.datos.find(x => x.sim === s) ?? pasos.find(x => x.sim === s && x !== p); return d ? `• ${s} = ${conUnidad(d.valor, d.unidad)}` : null; }).filter(Boolean);
  const partes = [pasos.length > 1 ? (es ? `Vamos despacio con el paso ${i + 1}:` : `Jaha mbeguekatu paso ${i + 1} reheve:`) : numero > 1 ? (es ? 'Este problema tiene un solo paso. Vamos despacio:' : 'Ko problema oguereko peteĩ paso añónte. Jaha mbeguekatu:') : (es ? 'Vamos despacio:' : 'Jaha mbeguekatu:')];
  if (p.porque) partes.push(L(p.porque)); if (razon && porque) partes.push(L(razon));
  partes.push(`${es ? 'La fórmula es' : 'Fórmula ha’e'} ${p.formula}.`, `${es ? 'Lo que ya sabemos' : 'Jaikuaáma'}:\n${nombres.join('\n')}`, `${es ? 'Cambiamos cada letra por su número' : 'Ñamoambue káda letra inúmero rehe'}: ${p.reemplazo}.`, `${es ? 'Y la cuenta da' : 'Ha cuenta ome’ẽ'} ${p.sim} = ${conUnidad(p.valor, p.unidad)}.`);
  partes.push(es ? (pasos.length > 1 ? 'Si te trabás en otro paso, decime el número y lo vemos.' : '¿Qué parte te cuesta: la fórmula o la cuenta?') : (pasos.length > 1 ? 'Repytáramo ambue paso-pe, ere chéve número ha jahecha.' : '¿Mba’épa hasy ndéve: fórmula térã cuenta?'));
  return { estado: 'explica', r, message: partes.join('\n\n') };
}

const RELLENO = /\b(?:y|ha|eso|esa|ese|esto|en|a|cuant[oa]s?|cual|es|seria|serian|sera|son|pasame|pasa|pasalo|pasar|convertilo|convertir|convertime|mbovy|mboy|me|lo|la|el|por favor|porfa|resultado|da|daria|pero|quiero|dame|pe|gui|=|1|w|m\/s|j|pa|n)\b|[¿?.,()=]|\d+/g;
/** «¿y en km/h?»: el mismo resultado en otra unidad. */
function otraUnidad(m, previo, lang) {
  if (m.datos.some(q => q.dim)) return null;
  const pedidas = [...unidadesPedidas({ ...m, pide: [] }), ...(m.guarani ? [...m.t.matchAll(/\b([a-z]+(?:\/[a-z]+)?)-?pe\b/g)].map(x => leerUnidad(x[1])).filter(Boolean) : [])];
  if (!pedidas.length) for (const x of m.t.matchAll(/\b(?:a|en|son|cuant[oa]s) ([a-z]+(?:\/[a-z]+\d?)?)\b/g)) { const u = leerUnidad(x[1]); if (u && u.largo === x[1].length && x[1].length > 1) pedidas.push(u); }
  if (pedidas.length !== 1 || m.t.split(' ').length > 14) return null;
  const [u] = pedidas, r = resolverLectura(previo);
  if (r.estado !== 'resuelto') return null;
  const x = r.c.resultados.find(y => y.unidad && unidadDe(y.unidad)?.dim === u.dim);
  if (!x) return null;
  const resto = m.t.replace(RELLENO, ' ').replace(/[^a-z/]+/g, ' ').trim().split(' ').filter(w => w && leerUnidad(w)?.dim !== u.dim && w.length > 2);
  if (resto.length > 1) return null;
  // «¿Y en kelvin?»: las temperaturas no cambian multiplicando.
  if (u.dim === 'temperatura') {
    const cuentas = { K: `${conUnidad(x.valor, '°C')} + 273,15 = ${conUnidad(x.valor + 273.15, 'K')}`, F: `${conUnidad(x.valor, '°C')} × 1,8 + 32 = ${conUnidad(x.valor * 1.8 + 32, '°F')}` };
    return cuentas[u.factor] && x.unidad === '°C' ? { estado: 'unidad', r, message: `${lang === 'es' ? 'Es la misma temperatura, en otra escala' : 'Ha’e temperatura peteĩchaite, ambue escala-pe'}: ${x.sim} = ${cuentas[u.factor]}.` } : null;
  }
  const eq = m.equivale.find(e => e.de.ver === u.ver), base = unidadDe(x.unidad), factor = (eq?.factor ?? u.factor) / base.factor, valor = x.valor / factor, es = lang === 'es', L = par => (es ? par[0] : par[1]);
  const cuenta = factor >= 1 ? `${conUnidad(x.valor, x.unidad)} ÷ ${ver(factor, 4)}` : `${conUnidad(x.valor, x.unidad)} × ${ver(1 / factor, 4)}`;
  return { estado: 'unidad', r, message: `${es ? 'Es lo mismo, en otra unidad' : 'Ha’e peteĩcha, ambue unidad-pe'}: ${L(x.que)}.\n\n${factor >= 1 ? `1 ${u.ver} = ${conUnidad(factor, x.unidad, 4)}` : `1 ${x.unidad} = ${conUnidad(1 / factor, u.ver, 4)}`}\n${x.sim} = ${cuenta} = ${conUnidad(valor, u.ver, 3)}` };
}

// ¿De qué habla el mensaje? Sigue al problema cuando todo lo que nombra es de la cuenta
// («¿por qué se divide?»), una magnitud («¿y la distancia?») o ya estaba en el enunciado.
// «¿Por qué flotan los barcos?» no: es otra pregunta y se contesta aparte.
const COMUNES = new Set(`y e o u ni que cual cuales quien cuanto cuanta cuantos cuantas como cuando donde porque por para de del al a en con sin la el los las lo un una unos unas se me te le les nos mi mis tu tus su sus yo vos ella es son era eran fue fueron ser sera seria sea esta estan estaba hay si no pero entonces ahora ya aun todavia eso ese esa esos esas esto este estos estas asi ahi aca alli alla mas muy tan tambien solo mismo misma otro otra otros otras todo toda nada algo bien mal hasta desde entre sobre vale valen da dan dio dado daria tiene tienen tenia queda quedo hace hacen hizo hago hacer hiciste haces pasa pasaria paso puede pueden puedo podes quiero queres sabes se dice dijiste decis digo entendi entiendo entender entendes comprendo comprendi capto explica explicame explicas explicar explicamelo mostra mostrame deci decime ayuda ayudame favor porfa profe che hola bueno dale ok ah eh uy vez nuevo mejor despacio facil dificil va van iba voy llega recorre tarda demora necesita km cm mm kg hz pa kpa kw atm min seg hs
ha mba'e mba'epa mba'ere mba'erepa mba'eicha mba'eichapa mboy mboypa mbovy mbovypa pe gui rehe guive peve ha'e upe upeva upei ko ko'a koa kova che nde ne cheve ndeve jey hagua oi ndaipori nantendei nantendeporai ndaikuaai emyesaka emyesakami ere ose ome'e ramo katu avei piko pa niko ningo mbeguekatu mba'eve rejapo ejapo ajapo ojejapo jajapo rejapova ojapo reipuru eipuru ojepuru reguenohe osevo koichaite upeicha koicha oguata ohupyty oguahe hetave michive aikuaase reikuaa ajavy hasy moogui mooguipa moopa ipora ohasa oho redividi rejapose`.split(/\s+/));
const DE_LA_CUENTA = /^(?:divi[ds]|multiplic|recorr|camina|avanza|coeficient|sum[aeoé]|rest[aeoé]|elev|cuadrad|raiz|negativ|positiv|signo|menos|formula|us[aeoó]|resultad|cuenta|calcul|paso|primer|segund|tercer|cuart|ultim|numer|cero|despej|reemplaz|unidad|convert|pas[aeo]|redonde|decimal|dato|problem|ejercici|enunciad|respuest|ecuacion|letra|parte|sac[ao]|sal[eio]|pus|pon|igual|doble|mitad|triple|duplic|aument|disminu|mayor|menor|luna|marte|jupiter|gravedad|metro|kilometro|minuto|hora|kilo|gramo|velocidad|rapidez|aceleraci|desaceler|tiempo|distancia|desplaz|posicion|altura|alcance|maxim|minim|fuerza|neta|resultante|masa|peso|normal|tension|rozamiento|energia|cinetica|potencia|mecanica|elastica|trabajo|rendimiento|presion|volumen|densidad|area|superficie|momento|brazo|angulo|frecuencia|periodo|vuelta|radio|inicial|final|media|promedio|total|horizontal|vertical|caudal|calor|temperatura|impulso)/;
const parecidas = (a, b) => { const n = Math.min(a.length, b.length, 5); return n >= 3 && a.slice(0, n) === b.slice(0, n); };
function palabrasNuevas(m, previo) {
  const dichas = previo.t.match(/[a-zñ']{3,}/g) ?? [];
  return (m.t.match(/[a-zñ']{2,}/g) ?? []).filter(w => !COMUNES.has(w) && !DE_LA_CUENTA.test(w) && !leerUnidad(w) && !dichas.some(p => parecidas(w, p))).length;
}
const hablaDeLoAnterior = (m, previo) => palabrasNuevas(m, previo) === 0;
const DUDA_DE_LA_CUENTA = /\bsegur[oa]\b|(?:creo|parece) que (?:esta|estas) mal|cambia (?:tu|la) respuesta|corregi(?:te|lo)|te equivocaste|estas equivocad|no es asi/;
// «¿y si…?», «¿y en aceite?»: un cambio del mismo problema.
const HIPOTESIS = /^(?:¿ ?)?(?:y |ha |e |pero )?si\b|^ha\b.*ramo\b|^(?:¿ ?)?(?:y|e|ha|pero) (?:en|con|sin|para|a|desde)(?: [^ ]+){1,4}$/, DEFINE = /\b(?:que (?:es|son|significa\w*|quiere decir)|formulas? de|diferencia|para que sirve\w*)\b|\bmba'?epa\b/;

const PIDE_OTRA_COSA = /\b(?:necesito|busco|dame|decime|calcul\w*|hall\w+|quiero (?:saber|calcular|hallar)) (?:la|el|los|las|cual|cuant\w*)\b/;
/** La respuesta al dato que se pidió. Una pregunta de otra cosa o un problema que se resuelve solo no lo son. */
export function contestaElDato(previo, texto) {
  const m = leerMensaje(texto);
  if ((/\?/.test(texto) && !hablaDeLoAnterior(m, previo)) || (m.datos.length && (PIDE_OTRA_COSA.test(m.t) || resolverLectura(m).estado === 'resuelto'))) return null;
  return completar(previo, texto, leerMensaje);
}

/** Un mensaje que sigue al problema anterior. null si no tiene que ver. `ajeno`: puede ser otra pregunta. */
export function seguir(texto, previo, lang, presentar) {
  const m = leerMensaje(texto);
  if (!previo || !esCorto(m)) return null;
  const conDatos = m.datos.some(q => q.dim), nuevas = palabrasNuevas(m, previo), suyo = conDatos || !nuevas;
  // Un enunciado entero que nombra otras cosas es otro problema: no se le suman los datos de antes.
  if (conDatos && nuevas > 1 && esProblema(m) && !/^(?:¿ ?)?(?:y|e|ha|pero|entonces|ahora|si)\b/.test(m.t)) return null;
  if (!suyo && !HIPOTESIS.test(m.t) && !DUDA_DE_LA_CUENTA.test(m.t)) return null;
  const dicho = seguirElProblema(m, previo, lang, presentar);
  return dicho && { ...dicho, sigue: true, ajeno: !suyo || (!conDatos && (DEFINE.test(m.t) || /mba['’]?[eé]pa/i.test(texto))) };
}
function seguirElProblema(m, previo, lang, presentar) {
  const dicha = explicar(m, previo, lang) ?? otraUnidad(m, previo, lang);
  if (dicha) return dicha;
  if (DUDA_DE_LA_CUENTA.test(m.t) && !m.datos.some(q => q.dim)) {
    const r = resolverLectura(previo);
    if (r.estado === 'resuelto') return { estado: 'resuelto', r, message: `${lang === 'es' ? 'Sí. Hice la cuenta de nuevo y la comprobé otra vez: da lo mismo.' : 'Heẽ. Ajapo jey cuenta ha acomproba jey: ose peteĩcha.'} ${escribir(r, lang, presentar(r.c.tema))}` };
  }
  if (!SIGUE.test(m.t) || (esProblema(m) && otroCuerpo(m, previo))) return null;
  const es = lang === 'es', c = cambiar(previo, m);
  if (!c) return null;
  if (previo.incompleta) return { estado: 'duda', message: es ? 'Para no mezclar los datos de antes con los nuevos, escribime el problema entero otra vez y lo resolvemos.' : 'Ani hag̃ua ambojehe’a umi dato, ehai jey chéve problema tuichakue ha jaresolve.' };
  if (c.aviso) return { estado: 'duda', message: es ? `Te sigo, pero ${c.aviso[0]}.` : `Aikũmby, ha katu ${c.aviso[1]}.` };
  if (c.l.pide.length === 1 && c.l.pide[0].que === 'masa' && c.l.de('M').length === 1 && c.soloPregunta) { const x = c.l.de('M')[0], v = conUnidad(x.valor, x.unidad); return { estado: 'dato', message: es ? `La masa ya la tenemos: ${v}. No cambia al ir a otro lugar: lo que cambia es el peso, porque cambia la gravedad.` : `Masa jaguerekóma: ${v}. Nokambiái ambue hendápe: okambiáva ha’e peso, okambiágui gravedad.` }; }
  const r = resolverLectura(c.l);
  if (r.estado !== 'resuelto') return { estado: r.estado, r, message: avisar(r, lang) };
  const { nombre, cita } = presentar(r.c.tema);
  // «¿y un auto a 40 m/s, cuánto tarda?»: se dice qué se toma del problema de antes.
  const deAntes = esProblema(m) && !c.nuevo && new RegExp(`\\bun[a]? ${CUERPO}`).test(m.t) ? c.l.datos.filter(q => q.dim && !q.ruido && !m.datos.some(x => x.unidad === q.unidad && Math.abs(x.valor - q.valor) < 1e-9)).map(q => conUnidad(q.valor, q.unidad)).join(', ') : '';
  if (deAntes) return { estado: 'resuelto', r, message: `${es ? `Seguimos con el mismo problema. Del anterior tomo ${deAntes}: si cambió, decímelo.` : `Jasegi peteĩ problema ndive. Ymaguarégui aipuru ${deAntes}: okambiáramo, ere chéve.`} ${escribir(r, lang, { nombre, cita })}` };
  return { estado: 'resuelto', r, message: `${c.soloPregunta || c.nuevo ? (es ? 'Seguimos con el mismo problema.' : 'Jasegi peteĩ problema ndive.') : (es ? 'Lo rehago con ese cambio.' : 'Ajapo jey upe cambio reheve.')} ${escribir(r, lang, { nombre, cita })}` };
}
