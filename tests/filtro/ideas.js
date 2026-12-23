// Ideas de Física que se pueden comprobar sin números: en qué se mide cada
// magnitud, qué es cada cosa, y qué le pasa a una cuando otra crece o baja.
// Son los tropiezos típicos de un texto escrito por una IA: suena bien, pero
// la causa está al revés. Los textos llegan en minúscula y sin tildes.

const MAGNITUDES = {
  'energia cinetica': 'energia cinetica|energia de(?:l)? movimiento',
  'energia potencial': 'energia potencial(?: gravitatoria)?',
  'velocidad angular': 'velocidad angular',
  'aceleracion centripeta': 'aceleracion centripeta',
  frenado: 'distancia (?:de|para|que necesita para|en) fren\\w+|frenada',
  brazo: 'brazo(?: de palanca)?|distancia al (?:eje|punto de apoyo|pivote|apoyo)',
  piston: 'piston|embolo',
  area: 'area(?: de apoyo| de contacto)?|superficie(?: de apoyo| de contacto)?',
  profundidad: 'profundidad|hondura',
  presion: 'presion', densidad: 'densidad', volumen: 'volumen', temperatura: 'temperatura',
  rozamiento: 'rozamiento|friccion', normal: 'fuerza normal|normal', peso: 'peso', masa: 'masa', inercia: 'inercia',
  potencia: 'potencia', trabajo: 'trabajo', momento: 'momento(?: de (?:la |una )?fuerza)?|torque|giro',
  periodo: 'periodo', frecuencia: 'frecuencia', aceleracion: 'aceleracion', gravedad: 'gravedad',
  corriente: 'corriente|intensidad', resistencia: 'resistencia', voltaje: 'voltaje|tension electrica|diferencia de potencial', onda: 'longitud de onda',
  velocidad: 'velocidad|rapidez', altura: 'altura', tiempo: 'tiempo', distancia: 'distancia|recorrido', fuerza: 'fuerza',
};
const NOMBRES = Object.entries(MAGNITUDES), TODAS = NOMBRES.map(([, re]) => re).join('|');
const cual = texto => NOMBRES.find(([, re]) => new RegExp(`^(?:${re})$`).test(texto))?.[0];

/* ---------- Qué le pasa a una cuando la otra crece ---------- */

// '+': crecen juntas; '-': una baja; '0': no tiene nada que ver.
const RELACION = {
  'masa aceleracion': '-', 'masa peso': '+', 'masa inercia': '+', 'masa energia cinetica': '+', 'masa energia potencial': '+', 'masa rozamiento': '+', 'masa densidad': '+',
  'fuerza aceleracion': '+', 'fuerza brazo': '-', 'fuerza presion': '+', 'fuerza trabajo': '+', 'fuerza momento': '+', 'fuerza piston': '+', 'presion piston': '0', 'distancia piston': '-',
  'area presion': '-', 'profundidad presion': '+', 'densidad presion': '+', 'altura energia potencial': '+', 'velocidad energia cinetica': '+', 'velocidad frenado': '+', 'velocidad aceleracion centripeta': '+',
  'periodo frecuencia': '-', 'periodo velocidad': '-', 'periodo velocidad angular': '-', 'frecuencia velocidad': '+', 'frecuencia velocidad angular': '+',
  'tiempo potencia': '-', 'trabajo potencia': '+', 'distancia trabajo': '+', 'brazo momento': '+', 'normal rozamiento': '+', 'peso rozamiento': '+', 'area rozamiento': '0',
  'rozamiento aceleracion': '-', 'rozamiento frenado': '-', 'gravedad peso': '+', 'volumen densidad': '-', 'resistencia corriente': '-', 'voltaje corriente': '+', 'onda frecuencia': '-',
};
const DE_CAIDA = { 'masa tiempo': '0', 'masa velocidad': '0', 'masa aceleracion': '0', 'peso tiempo': '0', 'peso velocidad': '0', 'peso aceleracion': '0', 'altura tiempo': '+', 'gravedad tiempo': '-' };
// Cuánto cambia la segunda si la primera se duplica: exponente.
const EXPONENTE = { 'velocidad energia cinetica': 2, 'velocidad frenado': 2, 'velocidad aceleracion centripeta': 2 };

const MAS = "mas|mayor(?:es)?|hetave|tuichave", MENOS = "menos|menor(?:es)?|sa'ive|michive|mbovyve";
const GRANDE = 'grandes?|larg[oa]s?|alt[oa]s?|fuertes?|rapid[oa]s?|anch[oa]s?|pesad[oa]s?|hond[oa]s?|profund[oa]s?|intens[oa]s?', CHICO = 'chic[oa]s?|pequen[oa]s?|cort[oa]s?|baj[oa]s?|debil(?:es)?|lent[oa]s?|angost[oa]s?|livian[oa]s?';
const SUBE = 'aument\\w+|crec\\w+|sub(?:e|en|is|imos|ir)|agrand\\w+|alarg\\w+|ojupi|okakuaa|okakuaave', BAJA = 'dismin\\w+|baj(?:a|an|as|amos|ar)|reduc\\w+|achic\\w+|acort\\w+|decrec\\w+|oguejy';
const VECES = { duplic: 2, doble: 2, triplic: 3, triple: 3, cuadruplic: 4, cuadruple: 4, 'cuatro veces': 4, 'nueve veces': 9, 'cuarta parte': 0.25, mitad: 0.5, 'tercera parte': 1 / 3, 'tercio': 1 / 3 };
const FACTOR = "(?:se )?(?:duplic\\w+|triplic\\w+|cuadruplic\\w+)|(?:es |sera |seria |se hace |tiene |vale )?(?:el |al )?(?:doble|triple|cuadruple)|(?:se hace |es |sera |crece |aumenta |se multiplica )?(?:por )?(?:cuatro|nueve) veces(?: mas (?:grande|alta|larga))?|(?:se reduce |baja |queda |es |se hace )?(?:a |en )?(?:la )?(?:mitad|cuarta parte|tercera parte)|(?:a )?un tercio";
const valorDe = texto => { const k = Object.keys(VECES).find(x => texto.includes(x)); return k ? VECES[k] : null; };

const PATRONES = [
  // «mayor fuerza», «mayor es la fuerza», «menos tiempo»
  [new RegExp(`\\b(${MAS}|${MENOS}) (?:es |sea |sera |seria |resulta )?(?:la |el |su |tu |de )*(${TODAS})\\b`, 'g'), m => ({ dir: new RegExp(`^(?:${MAS})$`).test(m[1]) ? 1 : -1, que: m[2] })],
  // «cuanto más largo es el brazo»
  [new RegExp(`\\bmas (${GRANDE}|${CHICO}) (?:es |sea |sera |esta |tiene |tenga )(?:la |el |su |tu )(${TODAS})\\b`, 'g'), m => ({ dir: new RegExp(`^(?:${GRANDE})$`).test(m[1]) ? 1 : -1, que: m[2] })],
  // «brazo más corto», «pistón grande», «la fuerza es mayor», «aceleración michĩve»
  [new RegExp(`\\b(${TODAS})(?: necesaria| que hace falta| neta| total)? (?:tambien )?(?:(?:es|sea|sera|seria|resulta|se hace|se vuelve|tiene que ser|ha'e) )?(?:(mucho )?mas )?(${GRANDE}|${CHICO}|${MAS}|${MENOS})\\b`, 'g'), m => ({ dir: new RegExp(`^(?:${GRANDE}|${MAS})$`).test(m[3]) ? 1 : -1, que: m[1] })],
  // «la masa aumenta», «si aumentás la masa»
  [new RegExp(`\\b(${TODAS})(?: necesaria| que hace falta| neta| total)? (?:tambien |va |se |te )*(${SUBE}|${BAJA})\\b`, 'g'), m => ({ dir: new RegExp(`^(?:${SUBE})$`).test(m[2]) ? 1 : -1, que: m[1] })],
  [new RegExp(`\\b(${SUBE}|${BAJA}) (?:tambien )?(?:la |el |su |tu )(${TODAS})\\b`, 'g'), m => ({ dir: new RegExp(`^(?:${SUBE})$`).test(m[1]) ? 1 : -1, que: m[2] })],
  // «la velocidad se duplica», «el doble de velocidad»
  [new RegExp(`\\b(${TODAS})(?: necesaria| que hace falta)? (?:tambien )?(${FACTOR})`, 'g'), m => { const f = valorDe(m[2]); return f && { dir: f > 1 ? 1 : -1, factor: f, que: m[1] }; }],
  [new RegExp(`\\b((?:el )?(?:doble|triple)|(?:la )?mitad|duplic\\w+|triplic\\w+) (?:de )?(?:la |el |su |tu )?(${TODAS})\\b`, 'g'), m => { const f = valorDe(m[1]); return f && { dir: f > 1 ? 1 : -1, factor: f, que: m[2] }; }],
];

function cambiosDe(frase) {
  const lista = [];
  for (const [re, leer] of PATRONES) {
    re.lastIndex = 0;
    for (const m of frase.matchAll(re)) {
      const x = leer(m), que = x && cual(x.que); if (!que) continue;
      if (/\b(?:no|ni|sin|nunca) (?:\w+ )?$/.test(frase.slice(Math.max(0, m.index - 14), m.index))) continue;
      const donde = { ...x, que, desde: m.index, hasta: m.index + m[0].length }, pisa = lista.findIndex(y => y.desde < donde.hasta && donde.desde < y.hasta);
      if (pisa < 0) lista.push(donde); else if (donde.factor && !lista[pisa].factor) lista[pisa] = donde;
    }
  }
  return lista.sort((a, b) => a.desde - b.desde);
}

function relacionFalsa(frase, contexto) {
  const cambios = cambiosDe(frase), cae = /\bca(?:e|en|er|ida)\b|suelt|ho'a/.test(contexto) && !/fuerza|empuj/.test(frase);
  for (let i = 0; i + 1 < cambios.length; i += 1) {
    const a = cambios[i], b = cambios[i + 1], entre = frase.slice(a.hasta, b.desde);
    if (a.que === b.que || entre.length > 90 || /^\s*(?:y|o|e|ni|pero|ha)\s|\b(?:que|pero|mientras|en cambio|aunque)\b/.test(entre) && !/\bmientras mas\b/.test(entre)) continue;
    const claves = [`${a.que} ${b.que}`, `${b.que} ${a.que}`], clave = claves.find(k => (cae && DE_CAIDA[k]) || RELACION[k]); if (!clave) continue;
    const signo = (cae && DE_CAIDA[clave]) || RELACION[clave];
    if (signo === '0' || a.dir * b.dir !== (signo === '+' ? 1 : -1)) return frase.slice(a.desde, b.hasta);
    if (a.factor && b.factor) {
      const n = (EXPONENTE[clave] ?? 1) * (signo === '+' ? 1 : -1), [x, y] = clave === claves[0] ? [a, b] : [b, a];
      if (Math.abs(x.factor ** n - y.factor) > 0.02 * y.factor) return frase.slice(a.desde, b.hasta);
    }
  }
  return null;
}

/** «X es directamente (inversamente) proporcional a Y». */
function proporcionFalsa(frase, contexto) {
  const cae = /\bca(?:e|en|er|ida)\b|suelt|ho'a/.test(contexto);
  for (const m of frase.matchAll(new RegExp(`\\b(${TODAS})\\b[^.;:]{0,40}?\\b(directa|inversa)mente proporcional(?:es)? (?:a |al |con |entre )?(?:la |el |su |tu )?(?:cuadrado de (?:la |el |su )?)?(${TODAS})\\b`, 'g'))) {
    const [x, y] = [cual(m[1]), cual(m[3])], signo = [`${x} ${y}`, `${y} ${x}`].map(k => (cae && DE_CAIDA[k]) || RELACION[k]).find(Boolean);
    if (signo && signo !== (m[2] === 'directa' ? '+' : '-')) return m[0];
  }
  return null;
}

/* ---------- En qué se mide cada una ---------- */

const N = 'newtons?|n\\b', KG = 'kilogramos?|kg\\b|gramos?|g\\b|kilos?\\b|toneladas?', J = 'joules?|j\\b|kwh|calorias?|kilojoules?|kj\\b';
const SE_MIDE = {
  velocidad: 'm\\/s(?![²^2])|km\\/h|km\\/s|metros? (?:por|cada) segundo(?! (?:al|cada|por))|kilometros? (?:por|cada) (?:hora|segundo)', aceleracion: 'm\\/s ?(?:²|\\^2|2)|metros? (?:por|cada) segundo (?:al cuadrado|cada segundo|por segundo)|n\\/kg|g\\b', gravedad: 'm\\/s ?(?:²|\\^2|2)|metros? (?:por|cada) segundo (?:al cuadrado|cada segundo|por segundo)|n\\/kg|newtons? por kilo',
  fuerza: N, peso: N, rozamiento: N, normal: N, masa: KG, inercia: KG, trabajo: J, 'energia cinetica': J, 'energia potencial': J, energia: J, potencia: 'watts?|vatios?|w\\b|kw\\b|kilowatts?|caballos?|hp\\b|cv\\b|joules? por segundo|j\\/s',
  presion: 'pascal(?:es)?|pa\\b|kpa|hpa|mpa|n ?\\/ ?m ?(?:²|\\^2|2)|newtons? por metro cuadrado|atm|bar|mmhg|milimetros? de mercurio', momento: 'n ?[·.*x]? ?m\\b|newtons? (?:por )?metros?|newtons?[·-]metros?', periodo: 'segundos?|s\\b|minutos?|horas?|dias?|anos?', tiempo: 'segundos?|s\\b|minutos?|horas?|dias?|anos?',
  frecuencia: 'hertz|hz\\b|khz|mhz|rpm|vueltas? por|oscilaciones por|1 ?\\/ ?s|veces por', 'velocidad angular': 'rad ?\\/ ?s|radianes por segundo|rpm|vueltas? por|grados? por segundo', densidad: 'kg ?\\/ ?m ?(?:³|\\^3|3)|g ?\\/ ?cm ?(?:³|\\^3|3)|kilogramos? por metro cubico|gramos? por centimetro cubico',
  distancia: 'metros?|m\\b|kilometros?|km\\b|centimetros?|cm\\b|milimetros?|mm\\b', altura: 'metros?|m\\b|kilometros?|km\\b|centimetros?|cm\\b', brazo: 'metros?|m\\b|centimetros?|cm\\b', area: 'metros? cuadrados?|m ?(?:²|\\^2|2)|cm ?(?:²|\\^2|2)|centimetros? cuadrados?', volumen: 'metros? cubicos?|m ?(?:³|\\^3|3)|litros?|l\\b|cm ?(?:³|\\^3|3)|centimetros? cubicos?|mililitros?|ml\\b',
  temperatura: 'grados?|°|celsius|kelvin|k\\b|fahrenheit', corriente: 'amper\\w*|a\\b', resistencia: 'ohm\\w*|ω|Ω', voltaje: 'volt\\w*|v\\b',
};
const CON_ENERGIA = `energia(?: cinetica| potencial| mecanica)?|${TODAS}`;
const sujetoDe = texto => { const m = new RegExp(`^(?:${CON_ENERGIA})$`).exec(texto); return m ? cual(texto) ?? (texto.startsWith('energia') ? 'energia' : null) : null; };
const ES_UNA_UNIDAD = /^(?:(?:el|la|los|las|un|una) )?(?:[a-zω°Ω]+ ?[·/.*x] ?[a-z0-9²³^]+|newton|joule|watt|vatio|pascal|hertz|kilo|gramo|metro|kilometro|centimetro|segundo|minuto|hora|litro|volt|amper|ohm|grado|kelvin|rad|tonelada|calori|[njwkgmsv]\b|kg|km|cm|pa\b|hz)/;

function unidadFalsa(frase, sujeto) {
  for (const m of frase.matchAll(new RegExp(`(?:\\b(${CON_ENERGIA})\\b[^.;:]{0,45}?)?\\b(?:se (?:mide|miden|expresa|expresan)(?: siempre)? en|(?:su |la )unidad(?: \\w+)?(?: del si)? es|oñemedi|ojemedi) (?:el |la |los |las |un |peteĩ )?([^,;:]{1,45})`, 'g'))) {
    const quien = m[1] ? sujetoDe(m[1]) : sujeto, resto = m[2].trim();
    if (!quien || !SE_MIDE[quien] || !ES_UNA_UNIDAD.test(resto)) continue;
    if (!new RegExp(`^(?:${SE_MIDE[quien]})`).test(resto)) return m[0];
  }
  return null;
}

/* ---------- Qué es cada cosa ---------- */

const NO_ES = {
  inercia: 'fuerza|energia|velocidad|aceleracion|tipo de fuerza', masa: 'fuerza|peso|volumen|energia', peso: 'masa|cantidad de (?:materia|masa)|energia|presion', velocidad: 'fuerza|energia|aceleracion', aceleracion: 'fuerza|energia|distancia|velocidad(?! (?:con|a) )|rapidez(?! (?:con|a) )', fuerza: 'energia|masa|velocidad|aceleracion|trabajo',
  trabajo: 'potencia|velocidad|tiempo', potencia: 'fuerza|energia total|cantidad de energia(?! (?:por|en cada|que se (?:usa|entrega|gasta|transfiere) (?:por|en|cada)))|cantidad de fuerza', energia: 'fuerza|potencia|velocidad', 'energia cinetica': 'fuerza|energia (?:guardada|almacenada|por la altura|de la altura)', 'energia potencial': 'fuerza|energia (?:del|de) movimiento', presion: 'energia|masa|trabajo|cantidad de fuerza', momento: 'energia|velocidad|peso',
  periodo: '(?:numero|cantidad) de vueltas|distancia|velocidad', frecuencia: 'tiempo|duracion', rozamiento: 'energia|velocidad', temperatura: 'calor\\b', densidad: 'peso|masa(?! (?:de|por|en|que hay en) (?:cada|un|una|el|unidad))|volumen', volumen: 'peso|masa', gravedad: 'masa|energia|velocidad',
};
function definicionFalsa(frase) {
  for (const m of frase.matchAll(new RegExp(`(?:^|[,;:¡(] ?|\\b(?:la|el|una?|que) )(?:la |el )?(${CON_ENERGIA}) (?:es|son|significa|quiere decir|ha'e) (?:igual a |lo mismo que |como |simplemente |en realidad |basicamente )?(?:una |la |el |un |peteĩ )?(?:especie de |tipo de |forma de )?([a-z]+(?: \\w+){0,8})`, 'g'))) {
    const quien = sujetoDe(m[1]);
    if (quien && NO_ES[quien] && new RegExp(`^(?:${NO_ES[quien]})\\b`).test(m[2])) return m[0];
  }
  return null;
}

/* ---------- Frases que siempre están mal ---------- */

const GIRA = /circular|\bcurva|\bgir(?:a|o|an|ando)\b|calesita|circunferencia|\bmcu\b/;
const SIEMPRE_MAL = [
  [/\bno tienen? peso\b|\bpierden? (?:su |el )?peso\b|\bsin peso porque\b/],
  [/(?:barco|bote|lancha|corcho|madera)[^.]{0,40}(?:mas livian\w|pesa menos)[^.]{0,15}que el agua/],
  [/(?:pared|no se mueve|sin mover\w*|quiet[oa]|sin que se mueva)[^.]{0,60}\b(?:igual|tambien|si) (?:hay|hac\w+|realiz\w+|se hace) (?:un )?trabajo/],
  [/(?:rozamiento|friccion)[^.;:]{0,60}(?:ayuda (?:siempre )?al? (?:movimiento|mover|avanzar)|a favor del movimiento|en (?:el )?mismo sentido (?:del|que el) movimiento)/],
  [/^(?:es )?(?:la |una )?fuerza que (?:siempre )?(?:ayuda|empuja|favorece)/, /que es (?:el |la )?(?:rozamiento|friccion)/],
  [/rapidez (?:es |sea |queda )?constante[^.]{0,40}(?:aceleracion (?:es |vale )?(?:cero|nula|0)\b|no (?:hay|tiene) aceleracion)/, GIRA],
  [/(?:la|esa|misma) fuerza (?:llega|se transmite|se reparte|es) (?:igual|la misma)[^.]{0,30}(?:liquido|pistones|embolos)/],
  [/velocidad (?:total )?(?:es|vale) (?:cero|0|nula)[^.]{0,30}(?:punto mas alto|arriba)/, /parabol|proyectil|oblicu/],
  // «Lo pesado cae más rápido»: solo pasa cuando el aire frena más a lo liviano.
  [/\b(?:pesad\w+|livian\w+|con (?:mas|mayor|menos|menor) (?:masa|peso)|de (?:mas|mayor|menos|menor) (?:masa|peso)|pohyi\w*|vevui\w*)\b[^.;]{0,30}(?<!\bno )\b(?:cae|caen|cayo|baja|bajan|llega|llegan|ho'a|og[ũu]ahe)\b[^.;]{0,20}\b(?:mas (?:rapido|lento|despacio|ligero)|antes|primero|despues|pya'eve|mbegueve|raẽ|rae)\b/, /^(?![^]*\b(?:aire|pluma|papel|hoja|paracaid\w*|resistencia|roza\w*|yvytu)\b)/],
  [/\b(?:en el vacio|sin aire)\b[^.;]{0,40}\b(?:pesad\w+|livian\w+)\b[^.;]{0,30}(?<!\bno )\b(?:cae|caen|llega|llegan)\b[^.;]{0,20}\b(?:mas (?:rapido|lento|despacio)|antes|primero|despues)\b/],
  [/\b(?:luna|marte|espacio)\b[^.]{0,30}(?:cambia|disminuye|baja|es menor|varia) (?:la|tu|su) masa|\bmasa\b[^.]{0,40}(?<!no )(?:cambia|varia|disminuye|es menor|es distinta|es otra)[^.]{0,25}\b(?:luna|marte|planeta|espacio|lugar)\b/],
  [/accion y (?:la )?reaccion[^.]{0,50}(?:mismo cuerpo|mismo objeto)/],
  [/(?:cuerpo|objeto)s? (?:en reposo|quietos?) no (?:tienen?|actuan?|hay)[^.]{0,20}fuerzas?/],
  [/no (?:hay|existe|actua) (?:la )?gravedad en (?:la luna|el espacio|el vacio|marte)|\b(?:luna|marte|espacio|vacio) no (?:hay|existe|tiene|actua) (?:la )?gravedad/],
  // El cuerpo no es empujado hacia adelante: sigue como venía.
  [/fren[^.;]{0,60}(?:aparece|hay|sale|actua|existe) (?:una )?fuerza[^.;]{0,20}(?:hacia|para|al?) (?:adelante|delante)/], [/una fuerza (?:te|nos|lo|los|la) (?:empuja|tira|manda|lleva) (?:hacia|para) (?:adelante|delante|afuera|el costado)/, /fren|curva|colectivo|\bauto/],
  // Cada movimiento con lo suyo.
  [/aceleracion (?:es )?constante(?: y)? (?:distinta|diferente) de cero|velocidad (?:cambia|aumenta|disminuye|crece|varia)\b/, /^(?![^]*\bmruv\b)(?![^]*\b(?:si|cuando|ya no|deja de)\b[^.;]{0,30}(?:velocidad|cambia))[^]*\bmru\b|(?<!no )es (?:un )?movimiento rectilineo uniforme(?! ?mente)/], [/(?:^|\bla |\bsu )velocidad (?:es |queda |se mantiene )(?:siempre )?(?:constante|igual|la misma)/, /^(?![^]*\bmru\b)[^]*\bmruv\b/],
  [/velocidad horizontal[^.;]{0,30}(?<!\bno )(?:\bva )?(?:bajando|baja|disminuy\w+|aument\w+|crec\w+|cambia|se frena|se reduce)\b/], [/^(?:si, )?(?:va |se va |se )?(?:bajando|disminuyendo|aumentando|creciendo|disminuye|aumenta|baja|crece|cambia|frena)/, /velocidad horizontal[^?.]*\?/],
  // Trabajo, energía y máquinas.
  [/trabajo[^.;]{0,30}(?:maximo|mayor)[^.;]{0,40}perpendicular|perpendicular[^.;]{0,40}trabajo (?:es )?(?:maximo|mayor)|trabajo (?:es |vale )?(?:cero|nulo)[^.;]{0,40}(?:misma direccion|mismo sentido|paralela)/],
  [/es la energia[^.;]{0,40}(?:por|debido a|gracias a) (?:su |la )?(?:velocidad|movimiento|moverse)|es la energia (?:de|del) movimiento/, /que es (?:la )?energia potencial/], [/es la energia[^.;]{0,40}(?:por|debido a|gracias a) (?:su |la |estar a cierta |estar en )?(?:altura|posicion|alto)/, /que es (?:la )?energia cinetica/],
  [/(?<!\b(?:no|ni|nunca|jamas|ningun\w*|nadie|sin)\b[^.;]{0,45})(?:sale mas (?:trabajo|energia)[^.;]{0,20}(?:entra|pone|recibe)|(?:multiplica|regala)n? (?:la )?energia|(?:maquina|palanca|polea|prensa|gato|rampa)\w*[^.;]{0,40}\bganan? (?:la )?energia|energia (?:se )?(?:crea|nueva)|(?:se )?(?:crea|fabrica|destruye)n? (?:una )?energia|se destruye)/, /energia|trabajo/],
  // Pascal, equilibrio, vectores, alcance, masa y peso.
  [/presion[^.;]{0,60}(?:solo|solamente|unicamente|nada mas) (?:al|en el|hacia el|hacia|para) (?:fondo|abajo)/], [/equilibrio[^.;]{0,60}(?:no (?:actua|recibe|tiene|hay)\w* (?:ninguna )?fuerzas?|sin (?:ninguna )?fuerzas?|siempre (?:esta |tiene que estar )?quieto)/],
  [/solo tiene (?:valor|modulo|un numero|cantidad|magnitud)|no tiene (?:direccion|sentido)/, /que es un vector|\bvector(?:ial)?\b[^.]{0,20}(?:es|son)\b/], [/(?:mayor|maximo|mas) alcance (?:es |se (?:logra|obtiene|da|consigue|alcanza) |siempre |con )*(?:a |un angulo de |un tiro de |un lanzamiento de )*(?!45)\d+ ?(?:°|º|grados)/],
  [/^si\b[^.;]*\b(?:lo mismo|iguales|la misma cosa|dos nombres)|\b(?:son|es) (?:exactamente )?(?:lo mismo|iguales|la misma cosa|dos nombres)/, /\bmasa y (?:el )?peso|\bpeso y (?:la )?masa/],
  [/(?:potencia|trabajo) y (?:la |el )?(?:trabajo|potencia|energia) son lo mismo|(?:velocidad y (?:la )?aceleracion|calor y (?:la )?temperatura) son lo mismo/],
  [/(?:necesita|hace falta|requiere) (?:siempre )?una fuerza (?:constante )?para (?:mantener|seguir|continuar)[^.]{0,30}(?:movimiento|velocidad constante|moviendose)/],
];

const NIEGA = /\b(?:no es (?:cierto|verdad|asi|que)|es (?:un )?(?:error|mito|falso)|falsa idea|parece que|parece no|no significa|mucha gente|se suele (?:creer|pensar)|creer que|pensar que|equivocad|no siempre|al contrario|ndaha'?ei)/;

/** Ideas de Física que el texto dice al revés. `texto` y `pregunta`, en minúscula y sin tildes. */
export function ideasFalsas(texto, pregunta = '') {
  const encontradas = [], contexto = `${pregunta} ${texto}`;
  const m = new RegExp(`\\b(?:que es|que significa|que mide|mba'?epa|define|defini)(?: ha'?e)? (?:la |el |un |una )?(${CON_ENERGIA})\\b`).exec(pregunta), sujeto = m ? sujetoDe(m[1]) : null;
  for (const frase of texto.split(/(?<=[.!?;])\s+|\n+/)) {
    if (!frase || /\?/.test(frase) || NIEGA.test(frase)) continue;
    const mal = relacionFalsa(frase, contexto) ?? proporcionFalsa(frase, contexto) ?? unidadFalsa(frase, sujeto) ?? definicionFalsa(frase) ?? SIEMPRE_MAL.find(([re, si]) => re.test(frase) && (!si || si.test(contexto)))?.[0].exec(frase)?.[0];
    if (mal) encontradas.push(mal);
  }
  return encontradas;
}
