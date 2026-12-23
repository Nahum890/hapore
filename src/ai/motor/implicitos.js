// Lo que el enunciado nombra y no dice: la altura del puente, a qué distancia
// estaba el árbol, la velocidad del otro. Sin ese dato no hay un resultado, y
// suponerlo (que sale del suelo, que el otro está quieto) sería inventar.
import { falta } from './nucleo.js';

const LUGARES = {
  puente: 'del puente', techo: 'del techo', tejado: 'del tejado', balcon: 'del balcón', edificio: 'del edificio', acantilado: 'del acantilado', barranco: 'del barranco', precipicio: 'del precipicio', andamio: 'del andamio', muro: 'del muro', campanario: 'del campanario', mirador: 'del mirador', trampolin: 'del trampolín', arbol: 'del árbol', cerro: 'del cerro', faro: 'del faro', globo: 'del globo', helicoptero: 'del helicóptero', avion: 'del avión', dron: 'del dron', poste: 'del poste',
  azotea: 'de la azotea', terraza: 'de la terraza', torre: 'de la torre', plataforma: 'de la plataforma', ventana: 'de la ventana', muralla: 'de la muralla', colina: 'de la colina', grua: 'de la grúa', avioneta: 'de la avioneta', escalera: 'de la escalera',
};
const DESDE_ALTO = new RegExp(`\\b(?:desde|de|del|en)(?: (?:lo|alto|el|la|un|una|borde|cima|arriba|parte|mas|alta|de|del|su|mi|ese|esa|este|esta)){0,6} (${Object.keys(LUGARES).join('|')})\\b`), PISO = /\b(?:primer|segundo|tercer|cuarto|quinto|sexto|septimo|octavo|noveno|decimo|ultimo|X\d+) piso\b/;
/** El lugar alto de donde sale: { es, gn } («del puente»), o null. */
export function lugarAlto(l) {
  const lugar = DESDE_ALTO.exec(l.s)?.[1];
  if (lugar) return { es: `la altura ${LUGARES[lugar]}`, gn: `${LUGARES[lugar].replace(/^(?:del|de la) /, '')} altura` };
  return PISO.test(l.s) ? { es: 'la altura de ese piso', gn: 'upe piso altura' } : null;
}

const SE_MUEVE = /\b(?:lanz|tir[aoe]|arroj|suelt|solt|ca[ei]|cay|dej|salt|dispar|pate|despid|resbal)/, LLEGA = /suelo|\bagua\b|\bpiso\b|lleg|\bca[ei]|\bcay|toc[ao]|impact|golpe|fondo|abajo|vuelo|en el aire|total/, NO_LLEGA = /\bmanos?\b|\bsub(?:e|ir|ida)\b|altura maxima|punto mas alto|mism[oa] (?:lugar|punto|nivel|altura)/;
const OBLICUO = l => l.de('G').length > 0 || /horizontal|parabol|oblicu/.test(l.s);
const sinDatos = (l, letras) => [...letras].every(x => !l.de(x).length);

// Una fuerza «inclinada» o «en diagonal»: cuánto cambia todo. Un plano inclinado es otra cosa.
const INCLINADA = /(?<!\b(?:plano|rampa|superficie|tabla|pista|calle|ladera|techo|terreno|suelo|piso|cuesta)(?: (?:muy|poco|bien))? )\b(?:inclinad[oa]s?|oblicu[oa]s?|en diagonal)\b/;
const LANZADO = /\b(?:lanz\w+|arroj\w+|tir(?:a|o|as|an|amos|aron)|dispar\w+)\b/, HACIA = /arriba|abajo|vertical|horizontal|angulo|parabol|oblicu|\bca[ei]|\bcay|suelo|\bpiso\b|\bmesa\b|hielo|\bpista\b|rued|rod|desliz|pared|\barco\b|cancha|recta|recto|puente|torre|edificio|techo|balcon|altura|subir|\bsube|\bbaj|flecha|avion|adelante|soga|cuerda/;

// «Un auto va a 90»: en km/h o en m/s cambia todo. Elegir una de las dos sería inventar.
const VA_A = /\b(?:v[ao]|van|iba|iban|vamos|viaja\w*|anda|andan|corr[eo]\w*|circula\w*|marcha\w*|llega\w*|velocidad|rapidez|sale|salio|pasa|pasaba|lanz\w+|tir\w+|pate\w+|frena\w*|baj[ao]|sub[eo]|vuela\w*|se mueve|movia)(?: \w+){0,3}? (?:a|de|es|con|desde|hasta)(?: (?:una velocidad de|unos|casi))? $/;
const DE_MOVIMIENTO = /^(?:velocidad|velocidad-(?:media|inicial|final)|tiempo|distancia|aceleracion|alcance|altura|altura-maxima|hora)$/;
function sinUnidad(l) {
  const van = l.sueltos.filter(q => q.letra === 'X' && VA_A.test(l.antes(q, 50)));
  if (!van.length || van.length !== l.sueltos.length || !l.pide.every(p => DE_MOVIMIENTO.test(p.que))) return null;
  const nums = van.map(q => q.texto), es = nums.join(' y '), gn = nums.join(' ha ');
  return { ...falta('mru', [`la unidad de ${es}: ¿km/h o m/s?`, `${gn} unidad: ¿km/h térã m/s?`]), sinUnidad: van.map(q => q.marca) };
}

/** { estado: 'falta', … } si el enunciado da por sabido algo que no dice, o null. */
export function implicitos(l) {
  if (!l.pide.length || l.relacion) return null;
  const bare = sinUnidad(l);
  if (bare) return bare;
  const pregunta = p => `${p.antes.slice(-30)} ${p.cola}`, oblicuo = OBLICUO(l), alto = lugarAlto(l);
  if (l.de('F').length === 1 && !l.de('G').length && INCLINADA.test(l.s) && !/plano inclinado|\brampa\b/.test(l.s) && l.pide.every(p => /^(?:trabajo|aceleracion|fuerza-normal|fuerza-neta|torque|velocidad|velocidad-final|potencia|fuerza-rozamiento|distancia|tiempo)$/.test(p.que))) return falta(l.pide.some(p => p.que === 'torque') ? 'momento' : l.pide.some(p => /^(?:trabajo|potencia)$/.test(p.que)) ? 'trabajo' : 'newton', ['el ángulo de la fuerza', 'fuerza ángulo']);
  if (/\b(?:pozo|aljibe)\b/.test(l.s) && SE_MUEVE.test(l.s) && sinDatos(l, 'LTFEPM') && l.pide.some(p => /^(?:tiempo|velocidad|velocidad-final)$/.test(p.que) && /fondo|\bagua\b|lleg|\bca[ei]|toc[ao]/.test(pregunta(p)))) return falta('caida-libre', ['la profundidad del pozo', 'pozo pypukukue']);
  // «Se lanza una piedra a 25 m/s. ¿Qué rapidez tiene a los 2 s?»: depende de para dónde.
  if (l.de('V').length === 1 && l.de('T').length === 1 && sinDatos(l, 'LGFMEP') && LANZADO.test(l.s) && !HACIA.test(l.s) && l.pide.every(p => /^(?:velocidad|velocidad-final|altura|posicion)$/.test(p.que))) return falta('caida-libre', ['si sale hacia arriba, hacia abajo o con un ángulo', 'osẽpa yvate gotyo, iguy gotyo térã ángulo reheve']);
  // «…y golpea el suelo a 14 m/s»: con la velocidad de llegada alcanza.
  const conLlegada = l.de('V').length === 1 && /\b(?:golpe\w+|lleg\w+|toc\w+|impact\w+|choc\w+|estrell\w+)(?: \w+){0,4} (?:a|con|de) (?:una velocidad de |unos )?$/.test(l.antes(l.de('V')[0], 60));
  if (alto && !conLlegada && SE_MUEVE.test(l.s) && sinDatos(l, 'LTFEQP') && !/\b(?:sonido|eco|escuch\w+|trabajo|resorte|al suelo del|desde el suelo)\b/.test(l.s)) {
    const llega = l.pide.some(p => (/^(?:tiempo|velocidad|velocidad-final)$/.test(p.que) && LLEGA.test(pregunta(p)) && !NO_LLEGA.test(pregunta(p))) || (oblicuo && (p.que === 'alcance' || (p.que === 'distancia' && /\bca[ei]|\bcay|lleg|toc[ao]|\bpie\b|\bbase\b|horizontal/.test(pregunta(p))))));
    if (llega) return falta(oblicuo ? 'movimiento-parabolico' : 'caida-libre', [alto.es, alto.gn]);
  }
  const estaA = p => p.que === 'altura' && /\besta(?:ra)?\b(?! (?:el|la|un|una) (?:puente|edificio|torre|ventana|techo|balcon|arbol|terraza))|\bse encuentra\b/.test(p.cola), [t] = l.de('T');
  const instante = t && !/(?:tard|demor)\w+|en (?:llegar|caer|tocar)/.test(l.antes(t, 60));
  if (!oblicuo && instante && sinDatos(l, 'LVFEP') && l.pide.some(estaA)) {
    if (/hacia arriba|para arriba/.test(l.s)) return falta('caida-libre', ['la velocidad con que lo lanzan', 'velocidad oñembohasa haguã']);
    if (/\b(?:suelt|solt|dej|ca[ei])/.test(l.s)) return falta('caida-libre', ['la altura desde donde cae', 'altura ho’a haguégui']);
  }
  if (oblicuo && sinDatos(l, 'LT') && l.pide.some(p => p.que === 'altura' && /\b(?:pasa|cruza|supera|sobrevuela|llega|va)\b(?: \w+){0,4} (?:por|sobre|a|al|cuando|encima)\b/.test(p.cola))) return falta('movimiento-parabolico', ['a qué distancia está ese lugar', 'mboýpa mombyry oĩ upe lugar']);
  // «¿A cuántos metros del árbol se detiene?», sin decir a cuántos estaba.
  if (sinDatos(l, 'L') && l.pide.some(p => p.que === 'distancia' && /^(?:del|de la|de un|de una) (?!(?:frenado|parada|salida|inicio|partida|origen|punto|lugar|comienzo|principio)\b)\w+(?: \w+){0,3} (?:se (?:detiene|para|queda|frena)|queda|para|frena)\b/.test(p.cola.trim()))) return falta('mruv', ['a qué distancia estaba cuando empezó a frenar', 'mboýpa mombyry oĩ oñepyrũrõ ofrena']);
  // Dos que se mueven y una sola velocidad.
  if (l.de('V').length === 1 && sinDatos(l, 'LA') && l.pide.some(p => p.que === 'distancia' && /\b(?:los|las|nos) separa\w*|\bentre (?:si|ellos|ellas|ambos|ambas|los dos|las dos)\b/.test(p.cola)) && !/quiet|parad[oa]|detenid|reposo|misma (?:velocidad|rapidez)|igual velocidad|cada un[oa]/.test(l.s)) return falta('mru', ['la velocidad del otro', 'ambue velocidad']);
  // «Llega a 4,5 m/s. ¿Qué aceleración tiene y cuánto recorre a los 6 s?»: esos 6 s son otros.
  if (t && l.de('T').length === 1 && l.de('V').length && sinDatos(l, 'LAF') && l.pide.length > 1 && l.pide.some(p => p.que === 'aceleracion') && l.pide.at(-1).que !== 'aceleracion' && l.pide.at(-1).cola.includes(t.marca) && /\b(?:a|en|durante) los (?:primeros )?$/.test(l.antes(t))) return falta('mruv', ['en cuánto tiempo llega a esa velocidad', 'mboy tiempo-pe og̃uahẽ upe velocidad-pe']);
  return null;
}
