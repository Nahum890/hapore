// Cuando el motor pide un dato, la respuesta suele ser «10 s» y nada más. Acá esa
// respuesta se suma al enunciado que quedó a medias y se vuelve a resolver todo,
// con las mismas comprobaciones que un problema escrito de una vez.
import { leer, resolverLectura } from './index.js';
import { limpiar, leerUnidad } from './numeros.js';
import { conUnidad } from './texto.js';

// [qué falta, clase del dato, cómo se dice en el enunciado ({} es el dato), unidad de
// ejemplo]. Van de lo más concreto a lo más general: cada una se lee una sola vez.
const FRASES = [
  [/altura de es[ae] (?:loma|lomada|colina|cresta|subida|cima|cerro|rizo)/, 'L', 'Ese lugar tiene una altura de', 'm'], [/altura a la que sube/, 'L', 'Sube hasta una altura de', 'm'],
  [/altura (?:del?|de la|de ese) \w+|altura desde donde \w+/, 'L', 'Sale desde una altura de', 'm'], [/profundidad del pozo/, 'L', 'El pozo tiene una profundidad de', 'm'],
  [/fuerza del otro/, 'F', 'La fuerza en sentido contrario es de', 'N'], [/fuerza de rozamiento/, 'F', 'La fuerza de rozamiento es de', 'N'], [/fuerza centripeta/, 'F', 'La fuerza centrípeta es de', 'N'],
  [/fuerza en el piston chico/, 'F', 'En el pistón chico se hace una fuerza de', 'N'], [/fuerza en el piston grande/, 'F', 'En el pistón grande hay una fuerza de', 'N'],
  [/area del piston chico/, 'S', 'El pistón chico tiene un área de', 'cm²'], [/area del piston grande/, 'S', 'El pistón grande tiene un área de', 'cm²'],
  [/cada cuanto da una vuelta(?: \(el periodo\))?/, 'T', 'Da una vuelta cada', 's'], [/cuantas vueltas da por segundo/, 'H', 'Gira a', 'vueltas/s'], [/cuanto tarda en dar esas vueltas/, 'T', 'Tarda', 's'], [/cuantas vueltas da en ese tiempo/, 'N', 'Da', 'vueltas'],
  [/cuanto pesa (?:el|la) \w+(?: \(o su masa\))?/, 'FM', 'La persona o cosa apoyada pesa', 'kg'], [/distancia de un extremo esta la carga/, 'L', 'La carga está a {} de un extremo', 'm'],
  [/largo del puente/, 'L', 'El puente mide', 'm'], [/largo del tren/, 'L', 'El tren mide', 'm'],
  [/temperatura inicial/, 'J', 'La temperatura inicial es de', '°C'], [/temperatura final/, 'J', 'La temperatura final es de', '°C'], [/calor especifico/, 'Z', 'El calor específico es de', 'J/(kg·°C)'],
  [/\bradio\b/, 'L', 'El radio es de', 'm'], [/longitud de onda/, 'L', 'La longitud de onda es de', 'm'], [/frecuencia/, 'H', 'La frecuencia es de', 'Hz'], [/\bmomento\b/, 'B', 'El momento es de', 'N·m'],
  [/cuanto se \w+/, 'L', 'Se deforma', 'cm'], [/constante del resorte/, 'K', 'La constante del resorte es de', 'N/m'], [/\bla resistencia\b/, 'O', 'La resistencia es de', 'Ω'], [/\bla corriente\b/, 'I', 'La corriente es de', 'A'], [/caudal/, 'Ñ', 'El caudal es de', 'm³/s'],
  [/velocidad con que sube/, 'V', 'Sube a', 'm/s'], [/tiempo de vuelo/, 'T', 'El tiempo de vuelo es de', 's'], [/el trabajo\b/, 'E', 'El trabajo es de', 'J'], [/distancia estaba cuando/, 'L', 'Hay un obstáculo a', 'm'], [/distancia esta ese lugar/, 'L', 'Ese lugar está a', 'm'],
  [/en cuanto tiempo llega/, 'T', 'Llega a esa velocidad en', 's'],
  [/velocidad final|velocidad con que llega/, 'V', 'La velocidad final es de', 'm/s'],
  [/velocidad inicial|(?:con (?:que|la) )?velocidad (?:empieza|(?:con|de) que (?:sale|lo lanzan))|con que (?:velocidad )?(?:sale|lo lanzan)/, 'V', 'La velocidad inicial es de', 'm/s'],
  [/velocidad/, 'V', 'La velocidad es de', 'm/s'], [/tiempo/, 'T', 'El tiempo es de', 's'], [/masa/, 'M', 'La masa es de', 'kg'],
  [/altura maxima/, 'L', 'La altura máxima es de', 'm'], [/altura/, 'L', 'La altura es de', 'm'], [/alcance/, 'L', 'El alcance es de', 'm'], [/profundidad/, 'L', 'La profundidad es de', 'm'],
  [/distancia al apoyo|distancia del apoyo/, 'L', 'La distancia al apoyo es de', 'm'], [/distancia/, 'L', 'La distancia es de', 'm'], [/largo/, 'L', 'El largo es de', 'm'],
  [/aceleracion/, 'A', 'La aceleración es de', 'm/s²'], [/coeficiente|rozamiento/, 'X', 'El coeficiente de rozamiento es', ''], [/rozamiento/, 'F', 'La fuerza de rozamiento es de', 'N'], [/fuerza/, 'F', 'La fuerza es de', 'N'],
  [/peso/, 'F', 'El peso es de', 'N'], [/angulo/, 'G', 'El ángulo es de', '°'], [/presion/, 'Q', 'La presión es de', 'Pa'], [/area|superficie/, 'S', 'El área es de', 'm²'], [/densidad/, 'D', 'La densidad del líquido es de', 'kg/m³'],
  [/voltaje/, 'Y', 'El voltaje es de', 'V'], [/potencia/, 'P', 'La potencia es de', 'W'], [/rendimiento/, 'R', 'El rendimiento es del', '%'], [/volumen/, 'U', 'El volumen es de', 'm³'], [/energia/, 'E', 'La energía es de', 'J'],
];
const NOMBRES = {
  'La velocidad final es de': ['la velocidad final', 'velocidad final'], 'La velocidad inicial es de': ['la velocidad con que empieza', 'velocidad oñepyrũha'], 'La velocidad es de': ['la velocidad', 'velocidad'], 'El tiempo es de': ['el tiempo', 'tiempo'],
  'La fuerza es de': ['la fuerza', 'fuerza'], 'El peso es de': ['el peso', 'peso'], 'La fuerza de rozamiento es de': ['la fuerza de rozamiento', 'fuerza de rozamiento'], 'La temperatura inicial es de': ['la temperatura inicial', 'temperatura iñepyrũ'], 'La temperatura final es de': ['la temperatura final', 'temperatura ipahápe'],
  'El puente mide': ['el largo del puente', 'puente puku'], 'El tren mide': ['el largo del tren', 'tren puku'], 'El pistón chico tiene un área de': ['el área del pistón chico', 'pistón michĩva área'], 'El pistón grande tiene un área de': ['el área del pistón grande', 'pistón tuicháva área'],
  'La altura máxima es de': ['la altura máxima', 'altura máxima'], 'El alcance es de': ['el alcance', 'alcance'], 'La distancia es de': ['la distancia', 'distancia'], 'La altura es de': ['la altura', 'altura'] };
const MULETILLA = /^(?:(?:ah+|aa+|eh|uh|uy|a ver|ok|dale|perdon|disculpa|si|bueno|profe|creo que|es que|y|ha|me olvide|cierto|verdad)\b[,.: ]*)+/;
// Lo que rodea a un número sin decir qué es.
const RELLENO = /\b(?:en|es|son|de|a|con|el|la|unos|unas|seria|serian|ha'e|ose|dato)\b|[\s,.:;=¿?¡!-]+/g;
const OTRA_MAGNITUD = /\b(?:radio|diametro|altura|largo|distancia|velocidad|fuerza|tiempo|area|angulo|periodo|frecuencia|presion|energia|trabajo|potencia|temperatura|coeficiente|rozamiento|volumen|densidad|aceleracion)\b/;
const NO_LO_SE = /^(?:no|nahaniri|nda'?ikuaai\w*|ndaipori\w*|nde'?iri?|ni idea|(?:eso )?no (?:se|lo se|dice|me dice|lo dice|aparece|esta|figura|tengo|hay|me dan|me da|sale|especifica))\b.{0,40}$/;

/** El enunciado en curso, vuelto a escribir con los valores que tiene ahora. */
const comoTexto = l => (l.fuente ?? l.s.replace(/\b[A-ZÑ]\d+\b/g, marca => { const q = l.dato(marca); return q ? `${String(q.valor).replace('.', ',')} ${q.unidad ?? ''}`.trim() : marca; })).replace(/[\s.]*$/, '');
const queFalta = r => limpiar((r.cosas ?? []).map(x => x[0]).join(' / '));
const mismoResultado = (a, b) => a.c.resultados.length === b.c.resultados.length && a.c.resultados.every((x, i) => x.unidad === b.c.resultados[i].unidad && Math.abs(x.valor - b.c.resultados[i].valor) <= 1e-6 * Math.max(1, Math.abs(x.valor)));

/**
 * Suma la respuesta al problema `l`, que estaba sin resolver. Devuelve null si no
 * tiene que ver, { l, r } con el problema completo (o con menos cosas por saber),
 * o { aviso, numero } si la respuesta sola no alcanza.
 */
export function completar(l, texto, leerMensaje) {
  const antes = resolverLectura(l);
  if (!['falta', 'duda', 'nose'].includes(antes.estado)) return null;
  const m = leer(texto), faltan = queFalta(antes);
  if (m.pide.length || m.t.split(' ').length > 28) return null;
  const dicho = m.t.replace(MULETILLA, '').trim(), datos = m.datos.filter(q => !q.ruido);
  // «¿km/h o m/s?» — «km/h»: la unidad va al lado de los números que no la tenían.
  if (antes.sinUnidad) {
    const repetido = datos.length && datos.every(q => q.letra === 'V' && antes.sinUnidad.some(s => l.dato(s)?.valor === q.valor)) ? datos[0].unidad : null;
    const sola = !datos.length ? leerUnidad(dicho.replace(/^(?:(?:en|son|es|seria|serian|va|van|a|de|todo|todos|los dos|las dos|ambos|ambas|ha'e|mokoive)\s+)+/, '').replace(/[.!?\s]+$/, '')) : null;
    const unidad = repetido ?? (sola?.dim === 'velocidad' ? sola.ver : null);
    if (!unidad) return null;
    const texto = l.s.replace(/\b[A-ZÑ]\d+\b/g, marca => { const q = l.dato(marca); return q ? `${String(q.valor).replace('.', ',')} ${antes.sinUnidad.includes(marca) ? unidad : q.unidad ?? ''}`.trim() : marca; });
    const n = leerMensaje(texto); n.fuente = texto;
    return { l: n, r: resolverLectura(n) };
  }
  // «10» y después «segundos»: van juntos.
  const unidad = l.numero !== undefined && !datos.length ? leerUnidad(dicho.replace(/[.!?]+$/, '')) : null;
  if (unidad) { const junto = l; const { numero } = l; delete junto.numero; return completar(junto, `${String(numero).replace('.', ',')} ${dicho}`, leerMensaje); }
  if (antes.estado === 'falta' && !datos.length && NO_LO_SE.test(dicho)) return { aviso: [
    `Sin ${lista(antes.cosas, 0)} no hay un único resultado: cualquier número que te diera sería inventado.\n\nFijate si el enunciado lo dice con otras palabras: «parte del reposo» es v_{0} = 0, «se detiene» es v = 0 y «cae» usa g = 9,8 m/s². Si no está, preguntale a tu profe, o decime un valor para probar y lo resolvemos con ese.`,
    `Ndojekuaáiramo ${lista(antes.cosas, 1)}, ndaipóri peteĩ resultado añónte: oimeraẽ número ame’ẽva ndéve oikóta inventado.\n\nEhecha enunciado he’ípa ambue ñe’ẽme: «osẽ reposo-gui» ha’e v_{0} = 0, «opyta» ha’e v = 0 ha «ho’a» oipuru g = 9,8 m/s². Ndaipóriramo, eporandu nde mbo’ehárape, térã ere chéve peteĩ valor ha jaresolve upéva reheve.`,
  ] };
  const suelto = datos.length === 1 && !datos[0].dim ? datos[0].valor : /^cero\W*$/.test(dicho) ? 0 : null;
  const sinPalabras = !m.datos.reduceRight((s, q) => `${s.slice(0, q.desde)} ${s.slice(q.hasta)}`, m.t).replace(MULETILLA, '').replace(/\bcero\b/, '').replace(RELLENO, '');
  // Cada cosa que falta, una vez: «velocidad final» no es también «velocidad».
  let resto = faltan;
  const opciones = FRASES.filter(([re]) => { const hay = re.test(resto); if (hay) resto = resto.replace(re, ' '); return hay; });
  const nombrada = opciones.filter(([re]) => re.test(m.t));
  const paraQue = q => (nombrada.some(x => x[1].includes(q.letra)) ? nombrada : opciones).filter(x => x[1].includes(q.letra)), escrito = q => m.t.slice(q.desde, q.hasta);
  if (sinPalabras && datos.some(q => q.dim && opciones.some(x => x[1].includes(q.letra))) && /\bcada\b|\botr[oa]\b|\bprimer[oa]\b|\blos dos\b|\blas dos\b|\balguno\b/.test(resto)) return { aviso: [`Para no poner ${escrito(datos[0])} en el lugar equivocado, escribime el problema entero con ese dato y lo resolvemos.`, `Ani hag̃ua amoĩ ${escrito(datos[0])} peteĩ hendápe oĩ’ỹháme, ehai chéve problema tuichakue upe dato reheve ha jaresolve.`] };
  const dudoso = sinPalabras && datos.find(q => q.dim && paraQue(q).length > 1);
  if (dudoso) { const nombres = i => paraQue(dudoso).map(x => NOMBRES[x[2]]?.[i] ?? x[2]).join(i ? ' térã ' : ' o '); return { aviso: [`¿${escrito(dudoso)} es ${nombres(0)}? Decime cuál y seguimos.`, `¿${escrito(dudoso)} ha’épa ${nombres(1)}? Ere chéve mávapa ha jasegi.`] }; }
  const frases = datos.filter(q => q.dim).map(q => { const [f] = paraQue(q); return f && `${f[2].includes('{}') ? f[2].replace('{}', escrito(q)) : `${f[2]} ${escrito(q)}`}.`; });
  if (suelto !== null) {
    const quieto = suelto === 0 && opciones.find(x => x[1] === 'V'), sinUnidad = opciones.find(x => x[1] === 'X');
    if (quieto) frases.push(`${quieto[2]} 0 m/s.`);
    else if (sinUnidad && suelto < 3) frases.push(`${sinUnidad[2]} ${String(suelto).replace('.', ',')}.`);
    else if (sinPalabras && opciones.length) { const n = String(suelto).replace('.', ','), u = opciones[0][3]; return { numero: suelto, aviso: [`¿${n} qué? Decime también la unidad (por ejemplo, «${n} ${u}») y lo resolvemos.`, `¿${n} mba’e? Ere chéve avei unidad (techapyrã, «${n} ${u}») ha jaresolve.`] }; }
  }
  // «El diámetro es 1 m» cuando faltaba el radio: vale lo que escribió, no nuestra frase.
  const nombraOtra = !nombrada.length && OTRA_MAGNITUD.test(m.t);
  const base = comoTexto(l), textos = [];
  if (dicho && !sinPalabras) textos.push(`${base}. ${/^(?:para |hacia )?(arriba|abajo)\W*$/.test(dicho) ? `va hacia ${/arriba|abajo/.exec(dicho)[0]}` : dicho}.`);
  if (frases.length && frases.every(Boolean) && !nombraOtra) textos.push(`${base}. ${frases.join(' ')}`);
  const pruebas = textos.map(x => { const n = leerMensaje(x); n.fuente = x; return { l: n, r: resolverLectura(n) }; });
  const hechas = pruebas.filter(x => x.r.estado === 'resuelto');
  if (hechas.length) return hechas.every(x => mismoResultado(x.r, hechas[0].r)) ? hechas[0] : null;
  // Con eso solo no alcanza, pero ya falta otra cosa.
  const avanza = datos.some(q => q.dim) && pruebas.find(({ r }) => r.estado === 'falta' && queFalta(r) !== faltan);
  if (avanza) return avanza;
  if (antes.estado !== 'falta' || !datos.some(q => q.dim) || !sinPalabras && !frases.some(Boolean)) return null;
  const leido = datos.filter(q => q.dim).map(q => conUnidad(q.valor, q.unidad));
  return { aviso: [`Con ${leido.join(' y ')} todavía no me alcanza: sigue faltando ${lista(antes.cosas, 0)}.`, `${leido.join(' ha ')} reheve ndohupytýi gueteri: ofalta ${lista(antes.cosas, 1)}.`] };
}
const lista = (cosas, i) => cosas.map(x => x[i]).join(i ? ' térã ' : ' o ');
