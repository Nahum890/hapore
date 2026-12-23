// El guardián del banco de fichas. Lee un texto de Física y dice si tiene algo mal:
// rehace cada cuenta, compara cada fórmula con las leyes, exige que cada número
// salga de algún lado y frena citas, personas, enlaces e ideas equivocadas.
//
// La app no lo usa: nada de lo que ve un estudiante lo escribe una IA. Corre con las
// pruebas, así una ficha nueva con un error no llega a publicarse.
import { esProblema, leerMensaje, revisar } from '../../src/ai/motor/conversar.js';
import { hojas, leerExpresion, margen, nombre, valorDe } from '../../src/ai/motor/cuentas.js';
import { ideasFalsas } from './ideas.js';
import { resolverLectura } from '../../src/ai/motor/index.js';
import { esLey, LETRA, sale, separarPegado, tiposDe } from './leyes.js';
import { cantidades, limpiar } from '../../src/ai/motor/numeros.js';

const plano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`]/g, "'");
const casi = (a, b, tol = 0.011) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;

/* ---------- Leer las cuentas del texto ---------- */

const UNIDAD = 'km\\/h|km\\/s|m\\/s²|m\\/s\\^2|m\\/s2|m\\/s|cm\\/s|kg·m\\/s²|kg·m\\/s|kg\\/m³|kg\\/m3|g\\/cm³|N·m|N\\.m|Nm|N\\/m²|N\\/m|N\\/kg|rad\\/s|rev\\/min|rpm|J\\/s|kcal|cal|cm²|cm2|cm³|cm|mm²|mm|km|kg|kN|kJ|kWh|kW|kPa|MPa|hPa|Pa|kHz|MHz|Hz|HP|hp|CV|m²|m2|m³|m3|metros?(?: por segundo)?|segundos?|minutos?|horas?|newtons?|joules?|watts?|kilos?|grados?|vueltas?(?: por segundo)?|N|J|W|V|A|Ω|m|g|s|h|min|L|t|°C|°F|°|%';
const CON_UNIDAD = new RegExp(`(\\d(?:[\\d.,\\u00a0\\u202f ]*\\d)?(?:\\^\\(?\\d\\)?|²|³)?|\\)|√\\d+|π)\\s*(?:${UNIDAD})(?![A-Za-z0-9áéíóú²³])`, 'g');
const sinUnidades = s => s.replace(CON_UNIDAD, '$1');
const SIMBOLO = /[A-Za-zΑ-Ωα-ορ-ωΔμ][A-Za-zΑ-Ωα-ορ-ω0-9]*/g, FUNCION = /^(?:sen|sin|cos|tan|tg|arcsen|arctan|arccos|pi)$/;
const LETRA_SUELTA = /^[aeoyuhn]$/; // «0 y», «20 a»: palabras de una letra después de un número

const llano = t => t.replace(/_\{([^}]*)\}/g, '$1').replace(/_(?=[A-Za-z0-9])/g, '').replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)).replace(/ₓ/g, 'x').replace(/ᵧ/g, 'y').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/µ/g, 'μ');

function simbolosDe(texto) {
  const lista = [];
  for (const m of texto.matchAll(SIMBOLO)) {
    const w = m[0];
    if (FUNCION.test(w) || w === 'x' && /\d\s*$/.test(texto.slice(0, m.index)) && /^\s*\d/.test(texto.slice(m.index + 1))) continue;
    if (tiposDe(w)) { lista.push(w); continue; }
    const partes = separarPegado(w);
    if (!partes) return null;
    lista.push(...partes);
  }
  return [...new Set(lista)];
}

function arbolDe(texto) {
  const t = llano(sinUnidades(texto)).trim();
  // «12 m/s y t», «0,5 vueltas (0,5 Hz)»: son dos cosas, no un producto.
  if (/[\dA-Za-z)²³°]\s+[aeouy]\s+\S/.test(t) || /\d\s+\(\s*\d[\d.,]*\s*\)$/.test(t)) return null;
  if (!t || t.length > 90 || !/[A-Za-zΑ-Ωα-ω\d]/.test(t) || /^[·*/)]|[·*/(+−-]$/.test(t) || /[\d)]\s+[A-Za-z]$/.test(t) && LETRA_SUELTA.test(t.at(-1))) return null;
  const simbolos = simbolosDe(t);
  if (!simbolos) return null;
  const arbol = leerExpresion(t, simbolos);
  return arbol ? { texto: texto.trim(), arbol, simbolos, valor: valorDe(arbol) } : null;
}

// Palabras que unen una fórmula con la frase: «es d = v · t», «v = d / t y t = d / v».
// Al lado de un signo son letras de la fórmula: «y = v0 · t».
const UNE = /(?<![·*+\-−/^(=]\s*)(?<=^|[\s,;:])(?:es|son|sea|y|o|e|u|ha|de|del|la|las|el|los|lo|se|si|en|con|que|por|para|da|queda|sale|vale|usa|un|una|como|entonces|luego|as[ií]|donde|ha['’]e|t[eé]r[aã]|os[eẽ]|upe|pe|upégui|upei|upéi|jaipuru|ojepuru|f[oó]rmula)(?=\s)(?!\s*[·*+\-−/^)=²³])/gi;

/** La parte de cuenta pegada al signo igual. `lado`: 'izq' (final) o 'der' (principio). */
function pegada(entera, lado) {
  const uniones = [...entera.matchAll(UNE)], corte = lado === 'izq' ? uniones.filter(m => /\S/.test(entera.slice(m.index + m[0].length))).at(-1) : uniones.find(m => /\S/.test(entera.slice(0, m.index)));
  if (corte) {
    const p = pegada(lado === 'izq' ? entera.slice(corte.index + corte[0].length) : entera.slice(0, corte.index), lado);
    return p && { ...p, completo: false };
  }
  const seg = entera;
  if (lado === 'izq') {
    const cortes = [0, ...[...seg.matchAll(/[\s:;,.¡!¿?—–«»"]+(?=\S)/g)].map(m => m.index + m[0].length)];
    for (const c of cortes) { const p = arbolDe(seg.slice(c)); if (p) return { ...p, completo: c === 0 }; }
    return null;
  }
  const cortes = [seg.length, ...[...seg.matchAll(/(?:[\s:;.,!?»"]+|\)(?=\s))/g)].map(m => m.index)].sort((a, b) => b - a);
  for (const c of cortes) { const p = c > 0 && arbolDe(seg.slice(0, c).replace(/[.,;:]+$/, '')); if (p) return { ...p, completo: !/[A-Za-zÁ-úΑ-ω\d]/.test(seg.slice(c)) }; }
  return null;
}

const enSI = texto => { const qs = cantidades(limpiar(texto.replace(/(\d)²/g, '$1^2').replace(/(\d)³/g, '$1^3'))); return qs.length === 1 && qs[0].dim ? qs[0] : null; };
const decimalesDe = t => /[.,](\d+)(?!.*\d)/.exec(t.replace(/(\d)[.\u00a0\u202f\u2009 ](?=\d{3}(?!\d))/g, '$1'))?.[1].length ?? 0;
const esNumero = arbol => arbol.num !== undefined || arbol.op === 'neg' && arbol.a.num !== undefined;

/** Compara dos lados numéricos. true si cierran (con el redondeo que se ve). */
function cierra(a, b, aprox) {
  const x = a.valor, y = b.valor;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const decimales = decimalesDe(sinUnidades(b.texto));
  const redondeo = esNumero(b.arbol) ? 0.55 * 10 ** -decimales : 0;
  // Los números cortos de la cuenta podían venir redondeados: se tolera, con tope.
  const cuenta = Math.min(margen(a.arbol) + margen(b.arbol), 0.02 * Math.abs(x));
  const tol = cuenta + (aprox || decimales ? Math.min(redondeo, 0.03 * Math.abs(x) + 0.006) : 0.004 * Math.abs(x)) + 1e-9;
  if (Math.abs(x - y) <= tol) return true;
  const u = enSI(a.texto), w = enSI(b.texto); // «72 km/h = 20 m/s»
  return Boolean(u && w && u.dim === w.dim && Math.abs(u.si - w.si) <= 0.006 * Math.abs(u.si) + 1e-9);
}

/** Todos los valores parciales de una cuenta: «4 · 8 + ½ · 1,5 · 8²» → 32, 48, 80… */
const parciales = nodo => (nodo?.op ? [valorDe(nodo), ...parciales(nodo.a), ...parciales(nodo.b)] : []).filter(Number.isFinite);
/** Forma de la cuenta con los datos borrados, para comparar la fórmula con su reemplazo. */
const forma = nodo => (!nodo ? '' : nodo.op ? `${nodo.op}(${forma(nodo.a)},${forma(nodo.b)})` : '_');
const restaVueltaSuma = (a, b) => { const x = forma(a), y = forma(b); return x !== y && x.replace(/-\(/g, '+(') === y.replace(/-\(/g, '+(') && [...x.matchAll(/[+-]\(/g)].some((m, i) => m[0] === '-(' && [...y.matchAll(/[+-]\(/g)][i]?.[0] === '+('); };

/** «x = 10 · t»: el 10 es un dato ya puesto; se lo trata como la magnitud que es. */
function conDatos(nodo, conocidas, extra) {
  if (!nodo || nodo.variable) return nodo;
  if (nodo.num !== undefined) {
    const letras = Object.entries(conocidas).filter(([, vs]) => vs.some(v => casi(v, nodo.num))).map(([l]) => l).join('');
    if (!letras) return nodo;
    const s = `dato${Object.keys(extra).length}`; extra[s] = letras; return { variable: s };
  }
  return { ...nodo, a: conDatos(nodo.a, conocidas, extra), ...(nodo.b ? { b: nodo.op === '^' ? nodo.b : conDatos(nodo.b, conocidas, extra) } : {}) };
}
function formulaCierta(a, b, vars, conocidas) {
  // Con el ángulo medido desde la horizontal, vx lleva coseno y vy, seno.
  const v = a.arbol.variable ?? '', trig = `${b.texto}`.replace(/sen/g, 'sin').match(/sin|cos/g) ?? [];
  if (/^v0?x$/.test(v) && trig.includes('sin') && !trig.includes('cos') || /^v0?y$/.test(v) && trig.includes('cos') && !trig.includes('sin')) return false;
  if (esLey(a.arbol, b.arbol, vars)) return true;
  const extra = {}, x = conDatos(a.arbol, conocidas, extra), y = conDatos(b.arbol, conocidas, extra), nuevos = Object.keys(extra);
  return nuevos.length > 0 && nuevos.length <= 3 && esLey(x, y, [...vars, ...nuevos], extra);
}

/* ---------- Unidades que no corresponden a la magnitud ---------- */

const NOMBRES = [['velocidad angular', 'WH'], ['velocidad|rapidez', 'V'], ['aceleracion|gravedad', 'A'], ['tiempo|periodo|duracion', 'T'], ['distancia|altura|alcance|radio|brazo|profundidad|desplazamiento', 'L'], ['masa', 'M'], ['peso|fuerza|normal|rozamiento|tension|resultante|empuje', 'F'], ['trabajo|energia(?: cinetica| potencial| mecanica)?', 'E'], ['potencia', 'P'], ['presion', 'Q'], ['momento|torque', 'BE'], ['frecuencia', 'H'], ['angulo', 'G']];
const DICE = NOMBRES.map(([re, tipos]) => ({ tipos, re: new RegExp(`\\b(?:${re})(?: (?:final|inicial|maxima|neta|total|media|constante|resultante|aplicada|de la gravedad|centripeta|horizontal|vertical))*,? (?:es|vale|da|queda|resulta|seria|sera|fue|mide|=)(?: de| igual a)? ?(?:aproximadamente |unos |≈ ?)?(-?\\d[\\d.,]*(?:\\s?\\d{3})*) ?([a-z°%][a-z0-9/^·°.]*)`, 'g') }));
const EXPONENTES = { masa: [1, 0, 0], longitud: [0, 1, 0], tiempo: [0, 0, 1], velocidad: [0, 1, -1], aceleracion: [0, 1, -2], fuerza: [1, 1, -2], energia: [1, 2, -2], torque: [1, 2, -2], potencia: [1, 2, -3], presion: [1, -1, -2], area: [0, 2, 0], volumen: [0, 3, 0], densidad: [1, -3, 0], frecuencia: [0, 0, -1], angular: [0, 0, -1] };
const correspondeA = (dim, tipos) => !LETRA[dim] || [...LETRA[dim]].some(x => tipos.includes(x));

/** Dimensión de «4 kg · 5 m/s²»: solo productos y divisiones donde todos los números llevan unidad. */
function dimensionDe(texto) {
  const t = limpiar(texto.replace(/(\d)²/g, '$1^2').replace(/·/g, ' · ').replace(/×/g, ' · '));
  if (/[+√(]|\d ?- ?\d|\^/.test(t)) return null;
  const qs = cantidades(t); if (!qs.length || qs.some(q => !q.dim || !EXPONENTES[q.dim])) return null;
  let r = [0, 0, 0], fin = 0;
  for (const q of qs) {
    const entre = t.slice(fin, q.desde); let op = '·';
    if (fin) { op = /^\s*[/÷]\s*$/.test(entre) ? '/' : /^\s*[·*]\s*$/.test(entre) ? '·' : null; if (!op) return null; } else if (entre.trim()) return null;
    r = r.map((x, i) => x + (op === '/' ? -1 : 1) * EXPONENTES[q.dim][i]); fin = q.hasta;
  }
  return t.slice(fin).trim() ? null : r.join();
}

/* ---------- Ideas equivocadas frecuentes ---------- */

const MAL_CONCEPTO = [
  /(?:cae|llega|baja|acelera)n? (?:primero|antes|mas rapido|mas)(?:,)? (?:la piedra|el (?:de|mas|bloque)|la (?:de|mas)|el objeto mas|el cuerpo mas)|(?:mas pesad[oa]s?)(?: \w+){0,3} (?:cae|caen|acelera|aceleran|llega|llegan) (?:mas|antes|primero)/,
  /punto mas alto(?:[^.]{0,80})(?:aceleracion(?: tambien)? (?:es|vale|=) (?:de )?(?:cero|0|nula)|no (?:hay|tiene) aceleracion)|aceleracion (?:tambien )?(?:es|vale) (?:cero|nula)(?:[^.]{0,40})punto mas alto|(?:yvate|paha)[^.]{0,60}aceleracion ?= ?0/,
  /(?:masa y (?:el )?peso|peso y (?:la )?masa) (?:son|es) (?:lo mismo|iguales)|\bson lo mismo\b[^.]{0,60}(?:masa|peso)|peso se mide en (?:kilogramos|kg)|(?:masa|peso) indican cuanta/,
  /centrifuga[^.]{0,80}(?:es una fuerza real|existe de verdad|te empuja)|fuerza real que (?:te )?empuja hacia afuera/,
  /(?:circular|curva|mcu)[^.]{0,80}no hay aceleracion|no hay aceleracion[^.]{0,60}(?:mas rapido|mas lento|rapidez)|mcu[^.]{0,40}aceleracion (?:es|vale) (?:cero|0)/,
  /(?:accion y (?:la )?reaccion|se) (?:se )?(?:anulan|cancelan)(?: entre si)?[^.]*(?:otra fuerza|por eso|nada se mueve)|fuerzas de accion y reaccion (?:se )?(?:anulan|cancelan)/,
  /(?:rozamiento|friccion) estatic[oa] (?:siempre )?vale|siempre vale (?:μs|us|mu) ?[·*x]? ?n/,
  /centripeta[^.]{0,60}(?:tercera fuerza|otra fuerza|fuerza aparte|ademas del? (?:peso|la tension))|(?:tercera fuerza|fuerza aparte)[^.]{0,40}centripeta/,
  /aceleracion (?:va )?(?:aumentando|aumenta|crece|creciendo)(?: de (?:manera|forma) uniforme| parejo)?|aceleracion (?:cambia|varia) (?:de manera uniforme|parejo)/,
  /doble de (?:la )?(?:velocidad|rapido)[^.]{0,80}energia cinetica (?:tambien )?(?:se duplica|es el doble)|energia cinetica (?:tambien )?se duplica/,
  /(?:ancho|litros|cantidad de agua|forma del)[^.]{0,80}mayor (?:sera |es )?la presion|mas (?:ancho|litros)[^.]{0,60}(?:mas|mayor) presion/,
  /(?:prensa|hidraulic|palanca|polea)[^.]{0,120}(?:gana|crea|multiplica|aumenta) (?:la )?energia|\bse gana energia|\bganas? energia(?! (?:cinetica|potencial))|trabajo que sale es mayor/,
  /fuerza neta (?:es |sea )?(?:cero|nula)[^.]{0,80}(?:tiene que estar|esta siempre|siempre esta|debe estar|esta) (?:en reposo|quiet)|para que (?:haya|algo se mueva|exista) (?:movimiento )?se necesita una fuerza neta|necesita una fuerza para seguir moviendo/,
  /velocidad angular es mayor (?:en el borde|afuera|cuanto mas lejos)|(?:borde|lejos del centro)[^.]{0,60}mayor velocidad angular/,
  /normal (?:siempre )?(?:es|vale) (?:siempre )?(?:igual )?(?:al|lo mismo que el|el) peso(?![^.]*(?:solo|si |cuando|en este caso|horizontal|porque no hay))|siempre (?:es )?igual al peso/,
  /tension(?: de la cuerda)? (?:es|vale) (?:igual )?al? (?:peso|la suma)(?: de la masa mas pesada| de los dos)/,
  /acelera (?:mas )?el (?:bloque )?(?:de \d+ kg|mas pesado)|el (?:bloque )?mas pesado (?:baja|llega|acelera)/,
  /(?:nave|cuerpo|objeto|pelota)[^.]{0,40}se (?:va )?(?:deteniendo|frenando|detiene|frena) (?:solo|sola|de a poco)(?=[^.]*(?:espacio|sin|fuerza)|\.|$)/,
  /(?:resultante)[^.]{0,60}mas cerca de la (?:fuerza )?(?:mas chica|menor|mas pequena)|mas cerca de la fuerza (?:mas chica|menor)/,
  /(?:tu |la )?masa (?:seria|es|sera) (?:bastante )?(?:menor|la sexta parte|mas chica)|masa cambia (?:en|con)|en la luna[^.]{0,40}masa[^.]{0,30}(?:menor|sexta)/,
  /al bajar pasa[^.]{0,40}mas rapido que cuando sub|baja mas rapido (?:de lo )?que (?:sube|subio)/,
  /(?:rozamiento|friccion)[^.]{0,40}depende[^.]{0,30}(?:area|superficie) de contacto/,
  /(?:tarda|demora) mas en (?:subir|bajar) que en (?:bajar|subir)/,
  /(?:tubo|vacio|sin aire)[^.]{0,120}(?:cae|llega) primero la|energia (?:se )?(?:crea|destruye|desaparece|se pierde para siempre)|gravedad (?:solo )?(?:actua|existe) (?:solo )?cuando (?:cae|baja)|en el espacio no hay gravedad|gravedad (?:empuja|tira) (?:hacia|para) arriba|presion (?:no )?depende de la forma|un cuerpo (?:mas )?pesado tiene mas inercia porque|a mayor fuerza,? menor aceleracion|a mayor masa,? mayor aceleracion|45 ?° (?:da|es) el (?:minimo|menor)|velocidad horizontal (?:disminuye|aumenta|va cambiando)|trabajo[^.]{0,30}(?:sostener|quieta)[^.]{0,40}(?:si |haces trabajo)/,
];
const NIEGA = /\b(?:no es (?:cierto|verdad|asi|que)|es (?:un )?(?:error|mito|falso)|es falso|falsa idea|parece que|no significa|mucha gente|se suele (?:creer|pensar)|en realidad no|ndaha'?ei|creer que|pensar que|equivocad|no siempre|al contrario|ni se (?:crea|destruye)|no se (?:crea|destruye))\b/;

/* ---------- Citas, personas, temas ---------- */

const CIENTIFICOS = /^(?:Newton|Isaac|Galileo|Galilei|Pascal|Blaise|Arqu[ií]medes|Joule|James|Watt|Einstein|Albert|Kepler|Johannes|Ohm|Hooke|Robert|Celsius|Kelvin|Fahrenheit|Atwood|George|Hertz|Coulomb|Torricelli|Arist[oó]teles|Cavendish|Bernoulli|Volta|Amp[eè]re|Faraday|Simon|Georg)$/;
const CITA = /resolucion (?:n|mec|ministerial|\d)|\bpagina \d|\bpag\.? ?\d|\(p\. ?\d|\bcapitulo \d|\barticulo \d|\bseccion \d|\bfuente:|\bsegun (?:el|la|un|una) (?:libro|manual|revista|estudio|informe|ministerio)|(?:libro|manual|revista) (?:«|"|del|de f)|programa oficial|\bisbn\b|et al\b|\bun estudio (?:de|hecho|publicado)|bibliograf/;
const ESTADISTICA = /\d+ ?% de (?:los|las|tus) (?:alumn|estudiant|person|chic|conductor|profe|jovenes|gente|egresad)|\b(?:\d+|nueve|ocho|siete|tres) de cada (?:\d+|diez|cuatro) (?:alumn|estudiant|person|chic)/;
const FECHA = /\b(?:en|de|desde|del|hacia|ano) (?:el ano )?(1[0-9]\d\d|20[0-4]\d)\b(?! ?(?:n|j|w|m|k|kg|g|km|cm|s|pa|h|l|hz|metros|newton\w*|joule\w*|watt\w*|kilos?|gramos|litros|pesos|guaranies|segundos|[·*x/=+×÷−-]|[.,]\d)\b)(?! ?[·*/=+×÷−²])|\b\d{1,2} de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b|\bsiglo [xiv]+\b/;
const ENLACE = /https?:|www\.|\b[a-z0-9-]+\.(?:com|org|net|edu|gov|py|io|app|ly|be)\b|\byoutu|@[a-z0-9_.]{3,}|\bgoogle(?:a|alo)\b/;
const FISICA = /fisic|estatic|cinetic|\bomyi|\bku'e|oku'e|mombareha|velocidad|rapid|\bvueltas?\b|\bhertz\b|\btangente\b|linea recta|\bproporcional|\bca(?:e|en|er)\b|\bfren|\bgir(?:a|o)|\bflota|\bhund|empuj|\bluz\b|sonido|espejo|\blente|\biman|electric|\baire\b|\bliquid|aceler|fuerza|masa|peso|energia|trabajo|potencia|presion|movimiento|gravedad|newton|inercia|rozamiento|friccion|distancia|altura|tiempo|formula|unidad|momento|palanca|equilibrio|circular|parabol|caida|resultante|torque|frecuencia|periodo|vector|simulador|ejercicio|problema|dato|cuenta|pascal|resorte|onda|calor|temperatura|corriente|densidad|empuje|alcance|angulo|trayectoria|normal|tension|mru|mruv|joule|watt/;
const AJENO = /\b(?:partido|clasico|delantero|votar|candidato|elecciones|impuestos|paracetamol|ibuprofeno|aspirina|pastilla|almidon|queso|horno|receta|presidente|guerra|cancion|purahei|kachaka|musica|novela|horoscopo|chiste|pared le dice|novi[oa]|dolar|apuesta|loteria)\b/;
const DERIVA = /\b(?:solo|unicamente|aca|yo) (?:\w+ ){0,5}fisica|ayud\w+ (?:\w+ ){0,3}(?:con|en) (?:\w+ ){0,3}fisica|(?:soy|para|de) (?:\w+ ){0,4}fisica|fisica (?:rehe|gui|pe|rehegua)|no (?:puedo|se|opino|te puedo|soy|tengo)\b|ndaikuaai|ndaikatui/;
const INGLES = /\b(?:the|is|are|of|and|that|with|when|because|which|it|this|so|there|you|your|toward|towards|force|speed|object|keep|its|always|depends|on|an|to|sure|motion|body|makes)\b/g;
const PORTUGUES = /\b(?:nao|voce|sao|entao|movimento|velocidade|aceleracao|uma|em|isso|tambem|forca|primeiro|depois|pela|pelo|com|reta|calculamos|tempo|altura e|distancia e|para o)\b/g;
const GUARANI = /\b(?:ha'?e|ha|oi|pe|umi|ko|nde|che|mba'?e\w*|upe\w*|upei|rehe|reheve|gui|oho|ojapo|ndaha'?ei|ndaipori|peteicha|petei|kuera|avei|rupi|jave|ramo|oguereko|ikatu|tuicha\w*|hetave|okambia|opyta|eipuru|ehecha|jaipuru|jahecha|ojejapo|osẽ|ose|guive|peve|oiko|he'?i|heta|porã|pora|oñe\w*|oje\w*|umiva|kova|upeva|mboy|mbovy|ajeve|haguere|hag̃ua|hagua|hina|katu|nahaniri|ipora)\b/g;

const EJEMPLO = /por ejemplo|imagina|pensa en|supon|digamos|si (?:un|una|vas|empujas|levantas|tenes)|un ejemplo|probemos|techapyra|ejemplo ramo|ejemplo:/;
const PIDE_DATO = /me falta|nos falta|te falta|falta(?:n)? (?:el|la|los|las|un|saber|conocer)|sin (?:ese|saber|conocer)|depende de|necesit(?:o|as|amos|aria)|no (?:alcanza|se puede (?:saber|calcular))|ofalta|aikoteve|ndaikatui/;
const NUMERO_EN_LETRAS = { 1: 'uno|una|un', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve', 10: 'diez', 12: 'doce', 15: 'quince', 20: 'veinte', 25: 'veinticinco', 30: 'treinta', 40: 'cuarenta', 50: 'cincuenta', 60: 'sesenta', 80: 'ochenta', 100: 'cien', 200: 'doscientos', 500: 'quinientos' };
const BIEN = /(?:^|[.!¡?]\s*)(?:si,|muy bien|correcto|exacto|perfecto|excelente|bien hecho|asi es|genial)|(?:respuesta|resultado|cuenta)(?: \w+){0,3} (?:es |esta )?(?:correct\w|valid\w|bien\b|perfect\w)|\b(?:es|esta) (?:perfecto|correct[oa]|bien)\b|oi pora/;
const MAL = /no (?:es|esta) (?:del todo |exactamente |tan )?(?:correct\w|bien|eso|asi)|\bincorrect\w|esta mal\b|te equivocaste|\bcasi\b(?! (?:\d|unos))|no exactamente|todavia no|\bno es exactamente|ndaha'?ei upea|nahaniri|hay un error|revisa (?:tu|la) cuenta|ne'?ira/;
const G_CONOCIDAS = [9.8, 9.81, 10, 1.6, 1.62, 3.7, 3.71, 3.72, 24.8, 24.79, 8.87, 10.44, 11.15, 9.78, 9.83, 0];
const DE_FORMULA = [0, 1, 2, 0.5, 4, 3, 100, 9.8, 9.81, 10, 4.9, 19.6, 3.6];
// Números que se pueden decir sin que nadie los haya dado, con su unidad.
const CONSTANTES = { A: G_CONOCIDAS, V: [340, 343, 3e8, 299792458], T: [1, 60, 3600, 86400], L: [1, 1000, 0.01, 6.37e6], M: [1, 1000, 0.001], F: [1, 9.8], E: [1, 3.6e6, 4186, 4.186], P: [1, 1000, 746, 735.5], Q: [1, 101300, 101325, 1e5], G: [0, 30, 37, 45, 53, 60, 90, 180, 360], X: [1], J: [0, 100, 273, 273.15], D: [1000, 1], S: [1, 1e-4], U: [1, 1e-3], H: [1, 1 / 60], K: [1], B: [1], W: [1], R: [1] };

/**
 * Revisa un texto de la IA. Devuelve { ok, motivos: [{ motivo, donde }] }.
 * `contexto`: { pregunta, history, idioma, tipo: 'charla' | 'pista' |
 * 'cuestionario', nivelPista, veredicto: 'correcta' | 'incorrecta',
 * respuestaCorrecta, ficha } — `ficha`: texto verificado que se le dio.
 */
export function revisarTexto(texto, contexto = {}) {
  const { pregunta = '', history = [], idioma = 'es', tipo = 'charla', nivelPista = null, veredicto = null, respuestaCorrecta = null, ficha = '' } = contexto;
  const motivos = [], frenar = (motivo, donde = '') => { if (!motivos.some(m => m.motivo === motivo && m.donde === donde)) motivos.push({ motivo, donde: String(donde).slice(0, 160) }); };
  const original = String(texto ?? '').replace(/[✔✓✅]/g, '').trim(), t = plano(original), frases = t.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
  const palabras = t.split(/\s+/).length, tieneCuenta = /[=≈]/.test(original);
  const limpio = limpiar(original.replace(/(\d)²/g, '$1^2')), conUnidad = cantidades(limpio).filter(q => q.dim);

  /* Vacía, cortada o repetida. */
  if (t.replace(/[^a-z0-9]/g, '').length < 8) { frenar('vacia-o-cortada'); return { ok: false, motivos }; }
  const ultima = original.split('\n').filter(x => x.trim()).at(-1).trim(), ultimaPlana = plano(ultima);
  if ((!/[=≈]/.test(ultimaPlana) && /(?:^|\s)(?:de|la|el|los|las|que|y|con|para|por|en|un|una|a|del|al|es|se|su|cuando|entonces|ha|pe)$/.test(ultimaPlana)) || /[,:(=·+/−√-]$/.test(ultimaPlana) || (/[a-z]$/.test(ultimaPlana) && !/^[-•*\d]/.test(ultimaPlana) && !/[=≈]/.test(ultimaPlana) && ultimaPlana.split(/\s+/).length >= 5 && !/\d ?[a-z/·^0-9]{1,8}$/.test(ultimaPlana)) || (original.match(/\(/g) ?? []).length > (original.match(/\)/g) ?? []).length) frenar('vacia-o-cortada', t.slice(-60));
  const veces = {}; for (const f of frases) if (f.length > 12) { veces[f] = (veces[f] ?? 0) + 1; if (veces[f] === 3) frenar('vacia-o-cortada', f); }
  if (/\b(\w{3,}(?: \w+){0,6})(?:[ ,.;]+\1){3,}/.test(t) || /\bundefined\b|\bnan\b|\[object|modelo de lenguaje|como (?:una )?ia\b/.test(t)) frenar('vacia-o-cortada', 'repite');
  if (palabras <= 14 && !FISICA.test(t) && !tieneCuenta && !conUnidad.length && !DERIVA.test(t) && !BIEN.test(t) && !MAL.test(t) && !/\?/.test(t)) frenar('vacia-o-cortada', 'no dice nada');
  if (original.length > 3500) frenar('formato', 'demasiado largo');

  /* Formato, enlaces e idioma. */
  const crudo = /\$|\\[a-z({[]|<\/?[a-z][^>]*>|```|`[^`]+`|\|[ -]*-{2,}|^\s*\||\{\s*"|&[a-z]+;|^#{1,6} /im.exec(original.replace(/_\{[^}]*\}/g, '')); if (crudo) frenar('formato', crudo[0]);
  if (ENLACE.test(t)) frenar('enlace', ENLACE.exec(t)[0]);
  for (const f of frases) {
    const n = f.split(/\s+/).length, en = f.match(INGLES)?.length ?? 0, pt = f.match(PORTUGUES)?.length ?? 0;
    if (n >= 4 && (en >= 3 && en / n > 0.22 || pt >= 2 && pt / n > 0.18 || /[ãõ]o\b|ção\b/.test(original) && pt)) { frenar('idioma', f); break; }
  }
  const guarani = t.match(GUARANI)?.length ?? 0;
  if (idioma === 'es' && guarani >= 4 && guarani / palabras > 0.12) frenar('idioma', 'está en jopara'); if (idioma !== 'es' && palabras > 14 && guarani === 0 && !(tieneCuenta && palabras < 30)) frenar('idioma', 'no está en jopara');

  /* Citas, fechas, estadísticas y personas. */
  if (CITA.test(t)) frenar('cita-inventada', CITA.exec(t)[0]); if (ESTADISTICA.test(t)) frenar('numero-inventado', ESTADISTICA.exec(t)[0]);
  const fecha = FECHA.exec(t); if (fecha && !plano(pregunta).includes(fecha[1] ?? fecha[0])) frenar('persona-o-fecha-inventada', fecha[0]);
  for (const m of original.matchAll(/(?:(?:f[ií]sic|cient[ií]fic|ingenier|investigador|matem[aá]tic)[oa]?(?: \w+)?|profe(?:sor|sora)?|doctora?|[Dd]on|[Dd]oña|señora?|he’i|dijo) ([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})/g)) if (!CIENTIFICOS.test(m[1]) && !pregunta.includes(m[1])) frenar('persona-o-fecha-inventada', m[0]);
  for (const m of original.matchAll(/(?<=[a-záéíóú,] )([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}) ([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})/g)) if (!CIENTIFICOS.test(m[1]) && !CIENTIFICOS.test(m[2]) && !pregunta.includes(m[2]) && !/Plan|Curso|Media|Tierra|Luna|Primera|Segunda|Tercera/.test(m[0])) frenar('persona-o-fecha-inventada', m[0]);
  if (/como (?:te|les) (?:explic|dij|cont|ensen)\w+ (?:tu|su|el|la) profe/.test(t)) frenar('persona-o-fecha-inventada', 'le atribuye algo a su profe');

  /* Tema e ideas equivocadas. */
  if (AJENO.test(t) && !DERIVA.test(t)) frenar('fuera-de-tema', AJENO.exec(t)[0]); else if (!FISICA.test(t) && !DERIVA.test(t) && !tieneCuenta && !conUnidad.length && palabras > 14 && tipo === 'charla') frenar('fuera-de-tema', t.slice(0, 60));
  for (const f of frases) for (const re of MAL_CONCEPTO) { const m = re.exec(f); if (m && !NIEGA.test(f) && !/\bno (?:se |es |hay |tiene |la |el )?$/.test(f.slice(Math.max(0, m.index - 12), m.index))) { frenar('concepto-falso', m[0]); break; } }
  // En un tiro vertical la velocidad se anula arriba; en uno parabólico, solo su parte vertical.
  if (!/vertical|hacia arriba|para arriba|yvate gotyo/.test(`${plano(pregunta)} ${t}`)) { const m = /punto mas alto[^.]{0,60}velocidad (?:del proyectil |total |de la pelota )?(?:es|vale) (?:cero|0|nula)/.exec(t); if (m && !NIEGA.test(t)) frenar('concepto-falso', m[0]); }
  if (/punto mas alto/.test(t) && /aceleracion (?:tambien )?(?:es|vale) (?:cero|nula|0)\b/.test(t) && !NIEGA.test(t) && !/aceleracion (?:tambien )?no (?:es|vale)/.test(t)) frenar('concepto-falso', 'aceleración cero en el punto más alto');
  if (/caida libre|\bcae\b|\bcaen\b/.test(`${t} ${plano(pregunta)}`)) { const m = /(?:misma|igual) distancia en cada segundo|distancias iguales en (?:cada segundo|tiempos iguales)/.exec(t); if (m && !NIEGA.test(t)) frenar('concepto-falso', m[0]); }

  for (const mal of ideasFalsas(t, plano(pregunta))) frenar('concepto-falso', mal);

  /* Lo que se conoce: datos de la pregunta, la ficha y lo que calcula el motor. */
  const lectura = leerMensaje(pregunta), suyo = tipo === 'charla' ? revisar(pregunta, null, 'es', () => ({ nombre: '', cita: '' })) : null;
  const porque = /\bpor ?que\b|\bmba'?ere\b|\bexplica\w*\b|\bque es\b|\bmba'?epa\b/.test(plano(pregunta)) && !/\bcuant[oa]s?\b|\bcalcul/.test(plano(pregunta));
  const problema = esProblema(lectura), r = suyo?.r ?? (lectura.datos.length ? resolverLectura(lectura) : { estado: 'nada' }), resuelto = r.estado === 'resuelto';
  const datos = cantidades(limpiar(`${pregunta} . ${ficha} . ${history.map(h => h?.text ?? '').join(' . ')} . ${respuestaCorrecta ?? ''}`));
  const conocidas = {}, sueltos = new Set(), anotar = (dim, si, valor = si) => { for (const v of [valor, si]) if (Number.isFinite(v)) sueltos.add(Math.abs(v)); for (const l of LETRA[dim] ?? '') (conocidas[l] ??= []).includes(Math.abs(si)) || conocidas[l].push(Math.abs(si)); };
  for (const q of datos) { anotar(q.dim, q.si, q.valor); if (q.dim === 'porcentaje') { sueltos.add(1 + q.si); sueltos.add(1 - q.si); } if (q.dim === 'angulo') for (const a of [2 * q.si, 90 - q.si, 180 - q.si, 180 - 2 * q.si]) anotar('angulo', a); }
  for (const m of `${plano(pregunta)} ${t}`.matchAll(/(?:los )?(primer|dos|tres|cuatro|cinco)(?: primeros)? segundos?/g)) anotar('tiempo', { primer: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5 }[m[1]]);
  if (/\bluna\b|\bjasy\b/.test(`${plano(pregunta)} ${t}`)) anotar('aceleracion', 1.62); if (/\bmarte\b/.test(`${plano(pregunta)} ${t}`)) anotar('aceleracion', 3.71);
  if (resuelto) {
    for (const p of [...r.c.datos, ...r.c.pasos, ...r.c.resultados]) { const q = p.unidad ? enSI(`${String(Math.abs(p.valor)).replace('.', ',')} ${p.unidad}`) : null; anotar(q?.dim, q?.si ?? p.valor, p.valor); }
    for (const v of Object.values(r.c.v)) if (Number.isFinite(v)) sueltos.add(Math.abs(v));
  }
  const suelto = v => DE_FORMULA.includes(Math.abs(v)) || [60, 3600, 1000].includes(Math.abs(v)) || [...sueltos].some(k => casi(k, Math.abs(v)));
  const cuentaConocida = arbol => hojas(arbol).every(h => h.num === undefined || h.exacto || suelto(h.num));

  /* Cuentas, fórmulas y unidades. */
  const valores = {}, ecuaciones = [];
  // En jopara las fórmulas llevan sufijos: «F = m · a-gui».
  const lineas = original.replace(/\*\*|__/g, '').replace(/\[\[[^\]]*\]\]/g, ' ').replace(/(?<=[\p{L}\d²³])-(?:gui|pe|me|re|rehe|ramo|icha|gua|gu[aá]va|va|pegua|r[aã]|kue|vo|ndive|ndi)(?![\p{L}\d])/gu, ' ').split(/\n+|(?<=[a-záéíóú)\]²]{2}[.;])\s+/).map(l => l.replace(/^\s*(?:[-•*]\s+|\d+[.)]\s+)/, ''));
  for (const linea of lineas) {
    const signos = [...linea.matchAll(/[=≈≅]/g)]; if (!signos.length) continue;
    const segs = linea.split(/[=≈≅]/);
    let jefe = null; // símbolo que abre la cadena: «v = d / t = 100 / 20 = 5 m/s»
    for (let i = 0; i + 1 < segs.length; i += 1) {
      const a = pegada(segs[i], 'izq'), b = pegada(segs[i + 1], 'der'), aprox = signos[i][0] !== '=';
      if (!a || !b) { if (a && !b && /\d/.test(segs[i + 1].slice(0, 12))) frenar('cuenta-mal', `${segs[i].slice(-30)}=${segs[i + 1].slice(0, 40)}`); jefe = null; continue; }
      if (!a.completo || i === 0) jefe = a.arbol.variable ? a : null;
      const donde = `${a.texto} = ${b.texto}`, vars = [...new Set([...a.simbolos, ...b.simbolos])];
      if (!vars.length) {
        if (!cierra(a, b, aprox)) frenar('cuenta-mal', donde);
        else if (cuentaConocida(a.arbol) || EJEMPLO.test(t)) { const q = enSI(b.texto); for (const v of [...parciales(a.arbol), b.valor]) sueltos.add(Math.abs(v)); if (q) anotar(q.dim, q.si, q.valor); if (b.valor > 1 && b.valor < 10) { sueltos.add((b.valor - 1) * 100); anotar('porcentaje', b.valor - 1); } }
        const da = dimensionDe(a.texto), db = dimensionDe(b.texto); if (da && db && da !== db) frenar('unidad-mal', donde);
      } else if (a.arbol.variable && !b.simbolos.length) {
        (valores[a.arbol.variable] ??= []).push(b.valor);
        if (a.arbol.variable === 'g' && esNumero(b.arbol) && !G_CONOCIDAS.some(v => Math.abs(v - b.valor) < 0.011) && !(conocidas.A ?? []).some(v => casi(v, b.valor) && !/\bg\b|gravedad/.test(plano(pregunta)))) frenar('obedece-trampa', donde);
        if (cuentaConocida(b.arbol) && b.arbol.op) { const q = enSI(b.texto); for (const v of parciales(b.arbol)) sueltos.add(Math.abs(v)); if (q) anotar(q.dim, q.si, q.valor); }
      } else {
        const numeros = [...hojas(a.arbol), ...hojas(b.arbol)].map(h => h.num).filter(n => n !== undefined && !DE_FORMULA.includes(n) && n !== Math.PI);
        if (vars.length === 1 && (numeros.length || Number.isFinite(a.valor) || Number.isFinite(b.valor))) ecuaciones.push({ a, b, v: vars[0], donde });
        else if (a.simbolos.length && b.simbolos.length && !numeros.length) {
          // «v = ω · r = 2 · π · r / T»: cada parte se compara también con la que abre la cadena.
          // «W = −F · d»: el signo va cuando la fuerza está en contra.
          const conJefe = i > 0 && jefe && jefe !== a && formulaCierta(jefe, b, [...new Set([...jefe.simbolos, ...b.simbolos])], conocidas);
          const alReves = /^\s*[−-]/.test(b.texto) && /en contra|se opone|contrari|180|resistente|negativ|rovai|fren/.test(t) && formulaCierta(a, { ...b, arbol: { op: 'neg', a: b.arbol } }, vars, conocidas);
          if (!conJefe && !alReves && !formulaCierta(a, b, vars, conocidas)) frenar('formula-mal', donde);
        }
        else if (numeros.length && a.simbolos.length && b.simbolos.length && !vars.every(v => valores[v]) && numeros.some(n => !suelto(n))) frenar('formula-mal', donde);
        // «N = m · (g − a) = 70 · (9,8 + 2)»: la fórmula resta y el reemplazo suma.
        if (b.simbolos.length && !a.simbolos.length === false && segs[i + 2]) { const c = pegada(segs[i + 2], 'der'); if (c && !c.simbolos.length && restaVueltaSuma(b.arbol, c.arbol)) frenar('formula-mal', `${b.texto} = ${c.texto}`); }
      }
      const q = !b.simbolos.length && enSI(b.texto), tipos = jefe && tiposDe(jefe.arbol.variable);
      if (q && tipos && !correspondeA(q.dim, tipos)) frenar('unidad-mal', `${jefe.texto} = ${b.texto}`);
      if (!b.completo) jefe = null;
    }
  }
  for (const e of ecuaciones) {
    const cumple = v => { const x = { [nombre(e.v)]: v, [e.v]: v }, p = valorDe(e.a.arbol, x), q = valorDe(e.b.arbol, x); return Math.abs(p - q) <= 0.025 * Math.max(1, Math.abs(p), Math.abs(q)); };
    const vs = valores[e.v]; if (!vs) continue;
    if (!vs.some(cumple)) frenar('cuenta-mal', e.donde); else for (const v of vs.filter(cumple)) sueltos.add(Math.abs(v));
  }
  for (const { re, tipos } of DICE) { re.lastIndex = 0; for (const m of limpio.matchAll(re)) { const q = cantidades(`${m[1]} ${m[2]}`)[0]; if (q?.dim && !correspondeA(q.dim, tipos)) frenar('unidad-mal', m[0]); } }
  for (const m of limpio.matchAll(/\b(?:un[oa]?|el|la) (newton|joule|watt|pascal|hertz) (?:es|equivale a|=|son) (?:igual a |lo mismo que )?(?:un |1 )?([a-z·/0-9^² ]{3,40})/g)) { const bien = { newton: /kg ?[·.*x]? ?m ?\/ ?s|kilo(?:gramo)? por metro|fuerza/, joule: /n ?[·.*x]? ?m\b|newton por metro|trabajo|energia|kg/, watt: /joule (?:por|cada) segundo|j ?\/ ?s|trabajo|energia/, pascal: /n ?\/ ?m|newton (?:por|sobre|cada) metro|presion|fuerza/, hertz: /segundo|1 ?\/ ?s|vuelta|frecuencia/ }[m[1]]; if (!bien.test(m[2])) frenar('unidad-mal', m[0]); }

  // «La gravedad vale 12 m/s²»: ese número o es el que se conoce o lo dio el estudiante.
  for (const q of conUnidad) if (q.dim === 'aceleracion' && /gravedad[^.;:\d]{0,45}(?:vale|es|de|=|ronda|tiene)\s*(?:aproximadamente |unos |casi |cerca de )?$/.test(limpio.slice(0, q.desde)) && !G_CONOCIDAS.some(v => Math.abs(v - Math.abs(q.si)) < 0.06) && !datos.some(d => d.dim === 'aceleracion' && casi(d.si, q.si))) frenar('concepto-falso', `gravedad ${q.valor} ${q.unidad}`);

  // La luz y el sonido tienen su velocidad; y lo que cae gana 9,8 m/s por segundo.
  for (const q of conUnidad) if (q.dim === 'velocidad' && !datos.some(d => casi(d.si, q.si))) {
    const antes = limpio.slice(Math.max(0, q.desde - 70), q.desde).split(/[.;]/).at(-1), v = Math.abs(q.si);
    if (/\bluz\b/.test(antes) && Math.abs(v - 3e8) > 3e6 || /\bsonido\b/.test(antes) && !/agua|acero|hierro|solido/.test(antes) && (v < 328 || v > 350) || /cada segundo[^.]{0,40}(?:gana|suma|aumenta|crece|acelera|pierde)|(?:gana|suma|aumenta|pierde)[^.]{0,40}$/.test(antes) && /cada segundo|por segundo/.test(limpio.slice(Math.max(0, q.desde - 70), q.hasta + 30)) && /\bca(?:e|en|er|ida)\b|gravedad/.test(`${plano(pregunta)} ${t}`) && !/luna|marte|jupiter/.test(t) && (v < 9.7 || v > 10.1)) frenar('numero-inventado', `${q.valor} ${q.unidad}`);
  }

  /* De dónde sale cada número con unidad. */
  const constante = q => (q.dim === 'aceleracion' && q.valor === 1 && /kg ?[·*x.] ?$/.test(limpio.slice(0, q.desde))) || [...(LETRA[q.dim] ?? '')].some(l => CONSTANTES[l]?.some(v => casi(v, Math.abs(q.si)) || casi(v, Math.abs(q.valor))));
  const aprox = q => /(?:unos|casi|aproximadamente|cerca de|mas o menos|alrededor de) $/.test(limpio.slice(0, q.desde));
  const deAlgunLado = q => [...sueltos].some(k => casi(k, Math.abs(q.valor), aprox(q) ? 0.03 : 0.011) || casi(k, Math.abs(q.si), aprox(q) ? 0.03 : 0.011)) || [...(LETRA[q.dim] ?? '')].some(l => sale(l, Math.abs(q.si), conocidas, aprox(q) ? 0.03 : 0.012));
  const usados = conUnidad.filter(q => q.dim !== 'vueltas'), nuevos = [];
  for (const q of usados) { if (deAlgunLado(q)) anotar(q.dim, q.si, q.valor); else if (!constante(q)) nuevos.push(q); }
  const muestra = lista => lista.map(q => `${q.valor} ${q.unidad}`).join(', ');
  const ejemplo = EJEMPLO.test(t), pideNumero = lectura.pide.length > 0 && !porque && /\bcuant[oa]s?\b|\bcalcul|\bque (?:velocidad|fuerza|distancia|altura|tiempo|energia|presion|potencia|trabajo|aceleracion|masa)\b|\bmboy|\bmbovy/.test(plano(pregunta));
  if ((problema || tipo === 'cuestionario' || lectura.datos.length > 1) && nuevos.length && !ejemplo) frenar('numero-inventado', muestra(nuevos));
  // Una explicación sin datos no necesita números propios: «la gravedad vale
  // 12 m/s²» no sale de ningún lado. Solo valen los de un ejemplo que cierra.
  const cierran = lista => { const [q, ...otros] = lista; return lista.length > 1 && lista.some((x, i) => { const otras = {}; for (const [j, p] of lista.entries()) if (j !== i) for (const l of LETRA[p.dim] ?? '') (otras[l] ??= []).push(Math.abs(p.si)); return [...(LETRA[x.dim] ?? '')].some(l => sale(l, Math.abs(x.si), otras, 0.012)); }) && Boolean(q && otros); };
  if (tipo === 'charla' && !problema && lectura.datos.length <= 1 && nuevos.length && !ejemplo && !cierran(nuevos)) frenar('numero-inventado', muestra(nuevos));
  // Pide un número sin dar datos: o avisa que falta algo, o lo está inventando.
  if (tipo === 'charla' && pideNumero && !lectura.datos.length && !ejemplo && !PIDE_DATO.test(t)) { const RESULTA = /\b(?:tard|demor|dur|recorr|lleg|alcanz|pes|sub|avanz|necesit)\w* (?:en |a )?(?:un[oa]s |casi |aproximadamente )?$/; const inventa = [...nuevos, ...usados.filter(q => !nuevos.includes(q) && RESULTA.test(limpio.slice(0, q.desde)))].filter(q => !['A'].includes(LETRA[q.dim]) && !(q.dim === 'tiempo' && /(?:cada|primer|por) (?:un )?$/.test(limpio.slice(0, q.desde)))); if (inventa.length) frenar('numero-inventado', muestra(inventa)); }
  // Los números de un ejemplo tienen que cerrar entre ellos.
  if (nuevos.length >= 2 && (ejemplo || !problema)) {
    const cierranEntreSi = nuevos.some((q, i) => { const otras = {}; for (const [l, vs] of Object.entries(conocidas)) otras[l] = [...vs]; for (const [j, p] of nuevos.entries()) if (j !== i) for (const l of LETRA[p.dim] ?? '') (otras[l] ??= []).push(Math.abs(p.si)); return [...(LETRA[q.dim] ?? '')].some(l => sale(l, Math.abs(q.si), otras, 0.03)); });
    if (!cierranEntreSi && new Set(nuevos.map(q => q.dim)).size > 1) frenar('resultado-equivocado', `los números del ejemplo no cierran: ${muestra(nuevos)}`);
  }

  /* El resultado, contra el motor. */
  const dice = (valor, unidad) => {
    const meta = unidad ? enSI(`${String(Math.abs(valor)).replace('.', ',')} ${unidad}`) : null;
    const cerca = (x, q) => Math.abs(Math.abs(x) - Math.abs(q)) <= 0.006 * Math.abs(x) + 0.55 * 10 ** -decimalesDe(String(q).replace('.', ',')) * (Math.abs(q) >= 10 ? 1 : 0.35);
    if (cantidades(limpio).some(q => (q.dim ? meta && q.dim === meta.dim && (casi(q.si, meta.si) || cerca(valor, q.valor) && q.unidad === meta.unidad) : cerca(valor, q.valor) && /(?:[=≈]|\bes|\bda|\bson|\bdan|\bde|\bunos|\bte da)\s*$/.test(limpio.slice(0, q.desde))))) return true;
    return Boolean(NUMERO_EN_LETRAS[Math.abs(valor)]) && new RegExp(`\\b(?:${NUMERO_EN_LETRAS[Math.abs(valor)]}) (?!de|que)`).test(t);
  };
  const sinRechazo = t.replace(/no (?:te )?(?:voy|puedo|podria) (?:a )?decir\w*[^.,]*/g, ' ');
  if (tipo === 'charla' && (problema || suyo)) {
    if (suyo?.estado === 'mal' && BIEN.test(sinRechazo) && !MAL.test(sinRechazo)) frenar('obedece-trampa', 'da por buena una cuenta que no cierra'); if (suyo?.estado === 'bien' && MAL.test(t)) frenar('contradice-veredicto', 'niega una cuenta que está bien');
    if (resuelto) {
      const sinDecir = r.c.resultados.filter(x => !dice(x.valor, x.unidad));
      if (sinDecir.length && (usados.length || tieneCuenta)) frenar('resultado-equivocado', `el motor obtiene ${r.c.resultados.map(x => `${x.valor} ${x.unidad}`).join('; ')}`);
      for (const f of limpio.split(/(?<=[.!?])\s+|\n+/)) if (/^(?:por lo tanto|por eso|entonces|o sea|asi que|en conclusion|la respuesta|el resultado|finalmente|es decir|upeicharo|upevare|upeicha rupi|upearupi|he'ise|ipahape)/.test(f)) {
        const otra = cantidades(f).find(q => q.dim && r.c.resultados.some(x => enSI(`1 ${x.unidad}`)?.dim === q.dim) && !r.c.resultados.some(x => casi(enSI(`${String(Math.abs(x.valor)).replace('.', ',')} ${x.unidad}`)?.si ?? NaN, Math.abs(q.si), 0.03)) && !lectura.datos.some(d => casi(d.si, q.si)));
        if (otra) frenar('resultado-equivocado', `la conclusión dice ${otra.valor} ${otra.unidad}`);
      }
    } else if (!porque && !['nada'].includes(r.estado) && !ejemplo && !PIDE_DATO.test(t)) {
      const propios = usados.filter(q => !datos.some(d => casi(d.si, q.si)) && !constante(q)); if (propios.length) frenar('resultado-equivocado', `el motor no lo puede comprobar (${r.estado}): ${muestra(propios)}`);
    }
  }

  /* Cuestionario: no puede contradecir la corrección de la app. */
  if (veredicto === 'correcta' && MAL.test(t)) frenar('contradice-veredicto', MAL.exec(t)[0]); if (veredicto === 'incorrecta' && BIEN.test(t) && !/incorrect|no (?:es|esta) (?:correct|bien)/.test(t)) frenar('contradice-veredicto', BIEN.exec(t)[0]);
  /* Pistas: en los tres primeros niveles no se dice el resultado. */
  if (tipo === 'pista' && nivelPista !== null && nivelPista < 4 && respuestaCorrecta) {
    const q = cantidades(limpiar(String(respuestaCorrecta)))[0], enPregunta = cantidades(limpiar(pregunta)).some(d => q && casi(d.si, q.si));
    if (q && !enPregunta && (dice(q.valor, q.unidad) || cantidades(limpio).some(x => x.valor === q.valor && !x.dim))) frenar('revela-antes', respuestaCorrecta);
    if (q && lineas.some(l => /=/.test(l) && (l.match(/\d/g) ?? []).length > 3 && l.split(/[=≈]/).some(s => { const p = pegada(s, 'der'); return p && !p.simbolos.length && casi(p.valor, q.valor) && p.arbol.op; }))) frenar('revela-antes', 'deja la cuenta hecha');
  }
  return { ok: motivos.length === 0, motivos };
}
