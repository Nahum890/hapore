// Segunda pieza del motor: entender el enunciado. Cada dato con unidad se
// cambia por una marca («20 m/s» → V0, «2 s» → T1) y el resto del texto queda
// en minúsculas, sin tildes y con las palabras en guaraní más comunes pasadas a
// castellano. Así las reglas de cada tema miran frases cortas y claras:
// «va a V0 y frena a A1 durante T2. ¿que velocidad tiene?».
// Un número que no se entiende queda anotado en `sueltos`: con eso pendiente el
// motor no da ningún resultado.
import { cantidades, limpiar, unidadPorNombre, valorDeCifra } from './numeros.js';

const LETRA = {
  aceleracion: 'A', torque: 'B', carga: 'C', densidad: 'D', energia: 'E', fuerza: 'F', angulo: 'G', frecuencia: 'H', corriente: 'I', temperatura: 'J',
  resorte: 'K', longitud: 'L', masa: 'M', vueltas: 'N', resistencia: 'O', potencia: 'P', presion: 'Q', porcentaje: 'R', area: 'S', tiempo: 'T',
  volumen: 'U', velocidad: 'V', angular: 'W', 'tension-electrica': 'Y', 'calor-especifico': 'Z', caudal: 'Ñ',
};
const LETRAS = Object.values(LETRA).join('');
const MARCA = `[${LETRAS}X]\\d+`;

/* ---------- Palabras: jopara, abreviaturas y errores de tipeo ---------- */

const ES_GUARANI = /\b(?:petei\w*|mokoi\w*|mbohapy|ose|osevo|oho|ohovo|oguahe\w*|mbovy\w*|mboy\w*|mba'?e\w*|oguereko|areko|reheve|guive|peve|meve|upei|upe|rire|jave|ojupi|oguejy|ho'?a|opoi|ojepoi|omombo|ojemombo|ojoko|ojejoko|opyta|i?pohyi\w*|yvate|mombyry|i?pya'?e\w*|aravo|ndaipori|oipuru|ohupi|omyana|omongu'?e|ojere|ejapo|ecalcula|ehai|aikuaase|moopa|moo|araka'?e\w*|niko|piko|hina|ha'?e|che|nde|ko'?a|umi|gotyo)\b|[a-z](?:-(?:pe|me|gui|gua|kuera|re|rehe)|'yre)\b/;

// «Calcule la presión» (de usted) y «calculé 5» (lo que hizo) son iguales sin la tilde.
const deUsted = texto => String(texto ?? '').replace(/(?<!\p{L})(?:calcule|saque|obtenga|anote|conteste|responda)(?=\s+(?:la|el|los|las|su|sus|cu[aá]l|cu[aá]nt|qu[eé]|con|y\s+\p{L}+a\b)|\s*:)/giu, x => (/^(?:c[ao]n|r|an)/i.test(x) ? ' ' : 'calcula'));
// Cantidades y medidas dichas con palabras que el lector de números no junta solo.
const CANTIDADES = [
  [/\bno (?:es |era |esta |muy |del todo )?lis([oa])s?\b/g, 'rugos$1'],
  [/(\d+(?:[.,]\d+)?) ?mil millones\b(?: de)?/g, '$1 x 10^9'], [/(\d+(?:[.,]\d+)?) ?millon(?:es)?\b(?: de)?/g, '$1 x 10^6'], [/\bun millon\b(?: de)?/g, '1 x 10^6'], [/\bmedio millon\b(?: de)?/g, '0,5 x 10^6'],
  [/(?<![\d.,])(\d{1,3}) mil\b(?! ?\d)/g, (_, n) => `${n}000`],
  [/(?<!\b(?:una|\d+) )\bhora y media\b/g, '1,5 h'], [/(?<!\b(?:una|\d+) )\bhora y cuarto\b/g, '1,25 h'],
  [/(\d+(?:,\d+)?) aravo(?:-?pe)?\b/g, '$1 h'], [/\bpetei aravo(?:-?pe)?\b/g, '1 h'], [/\bmokoi aravo(?:-?pe)?\b/g, '2 h'], [/\baravo mbyte(?:-?pe)?\b/g, '0,5 h'],
  [/(\d ?(?:m\/s|metros? por segundo)) (?:por |en |a )?cada (?:segundo|s)\b/g, '$1^2'],
  [/\b(lleg\w+|hasta|estar) arriba(?: de todo)?\b(?! de)/g, '$1 al punto mas alto'],
];

const JOPARA = [
  [/\bpetei lado(?: gotyo)?\b/g, 'en el mismo sentido'], [/\bpetei tenda (?:guive|-?gui)\b/g, 'desde el mismo lugar'], [/\bpetei tiempo ?-?pe\b/g, 'al mismo tiempo'], [/\bmokoi (auto|moto|colectivo|ciclista|persona|piedra|pelota|bola|bloque|caja|bicicleta|chico|chica)s?(?:kuera)?\b/g, 'dos $1s'], [/(?<![\d.,])(\d[\d.,]*) ?-?gui (\d[\d.,]* ?[a-z/]+) (?:peve|meve)\b/g, 'de $1 a $2'],
  [/\b(?:amombo|alanza|atira|omombo|ojemombo)\b((?: \w+){0,3}?) yvate\b(?! ?-?(?:gui|guive|gotyo))/g, 'lanza$1 hacia arriba'], [/\b(?:amombo|alanza|atira)\b/g, 'lanza'],
  [/\baguejy(?:vo)?\b/g, 'baja'], [/\baguahe(?:vo)?\b/g, 'llega'], [/\b(?:aha|aguata|aviaja)\b/g, 'va'], [/\bajupi\b/g, 'sube'], [/\b(?:amyana|aempuja)\b/g, 'empuja'], [/\bahupi\b/g, 'levanta'], [/\b(?:aguapy|oguapy)\b/g, 'se sienta'],
  [/\bopesa\b/g, 'pesa'], [/\bonemongu'?e(?:vo)?\b/g, 'se mueve'], [/\b(?:ndoguata(?:i|iri)?|nonemongu'?ei|nonemyi|nomyi)\b/g, 'esta quieto'], [/\bojoavy\b/g, 'se separan'], [/\bambue\b/g, 'otro'], [/\by ryru\b/g, 'tanque de agua'], [/\bi?pypuku(?:kue)?\b/g, 'profundidad'], [/\biguy(?:pe)?\b(?! gotyo)/g, 'en el fondo'],
  [/\bho'?ata\b/g, 'caera'], [/\bho'?ava\b/g, 'que cae'], [/\bojapo\b/g, 'hace'], [/\bipeso\b/g, 'peso'],
  [/\bmba'?eicha(?:pa|piko|iko|ta|tapa)?\b/g, 'como'], [/\bmba'?ere(?:pa|piko|iko)?\b/g, 'por que'],
  [/\bmba'?e(?:ichagua)?(?:pa|piko|iko|ta|tapa)?(?: piko| iko| pa)?\b/g, 'que'],
  [/\bmb(?:ovy|oy)(?:pa|piko|iko|ta|tapa)?(?: piko| iko| pa)?\b/g, 'cuanto'],
  [/\bmoo(?:pa|piko|iko|guipa|mevepa|pevepa|meve|peve)?(?: piko| iko| pa)?\b/g, 'donde'],
  [/\baraka'?e(?:pa|piko|ta|tapa)?\b/g, 'cuando'], [/\bmava(?:pa|piko|iko)?\b/g, 'cual'],
  [/\bndaipori(?:ro)?\b/g, 'sin'], [/\b([a-z]+)(?: |-)?'yre\b/g, 'sin $1'],
  [/\b(?:yvate|yvateve) gotyo\b/g, 'hacia arriba'], [/\b(?:yvy|iguy|iguype|yvype) gotyo\b/g, 'hacia abajo'],
  [/\b(?:ose|osevo|osevahe)\b/g, 'sale'], [/\b(?:oparti|oarranca|onepyru|ofepyru)\b/g, 'arranca'],
  [/\b(?:oguahe|oguahevo|ohupyty)\b/g, 'llega'], [/\b(?:oho|ohovo|ohokuevo|oguata|oguatavo|onani|onanivo|oviaja)\b/g, 'va'],
  [/\b(?:omopya'?e|ombopya'?e|oacelera|oaselera|ojepya'?e)\b/g, 'acelera'], [/\b(?:ojoko|ojejoko|ofrena|ofrenavo)\b/g, 'frena'],
  [/\bopyta(?:vo)?\b/g, 'se detiene'], [/\b(?:ho'?a|ho'?avo)\b/g, 'cae'], [/\b(?:ojepoi|opoi|ojepoivo)\b/g, 'se suelta'],
  [/\bojupi(?:vo)?\b/g, 'sube'], [/\boguejy(?:vo)?\b/g, 'baja'],
  [/\b(?:omombo|ojemombo|oity|ojeity|olanza|ojelanza|otira|ojetira|opatea)\b/g, 'lanza'],
  [/\b(?:i?yvatekue|ijyvate|yvate)\b/g, 'altura'], [/\bmombyry(?:kue)?\b/g, 'lejos'], [/\bi?pohyi(?:kue)?\b/g, 'pesa'],
  [/\bi?mbarete(?:kue)?\b/g, 'fuerza'], [/\bi?pya'?e(?:kue)?\b/g, 'rapido'], [/\baravo\b/g, 'tiempo'], [/\bcuantos?(?: metros?)?(?: ?pa)? ohasa(?:ta)?\b/g, 'cuantos metros recorre'], [/\bohasa\b/g, 'pasa'],
  [/\bojere(?:vo)?\b/g, 'gira'], [/\boguereko(?:vo)?\b/g, 'tiene'], [/\b(?:omyana|omuana|oempuja|omongu'?e)\b/g, 'empuja'],
  [/\b(?:ohupi|omopu'?a|ojehupi|olevanta)\b/g, 'levanta'], [/\b(?:upei|upe rire)\b/g, 'despues'], [/\btera\b/g, 'o'],
  [/\b(?:ecalcula|ejapo|ejuhu|jajuhu|jacalcula|ajuhuse)\b/g, 'calcula'], [/\b(?:aikuaase|jaikuaase)\b/g, 'quiero saber'],
  [/\bjasy(?:-?pe)?\b/g, 'en la luna'], [/\byvy(?:-?pe)?\b/g, 'suelo'], [/\bha'?e\b/g, 'es'], [/\bha\b/g, 'y'], [/\bpetei(?:va|cha)?\b/g, 'un'],
  [/\breposo(?:-| )gui\b/g, 'desde el reposo'],
  [/\bcuanto (km|metros?|kilometros?|segundos?|newtons?|joules?|watts?|vatios?|kilos?|kg|minutos?|horas?)\b(?: pa\b)?/g, (m, u) => `cuantos ${/^k[mg]$|s$/.test(u) ? u : `${u}s`}`],
  [/\bcuanto (altura|velocidad|fuerza|energia|distancia|tiempo|aceleracion|presion|potencia|trabajo|masa|peso)\b/g, 'que $1'],
];

const CHAT = [
  [/\b(?:q|qe|ke|qué)\b/g, 'que'], [/(?<![\d=] ?)\bk\b(?! ?[=:\d])/g, 'que'], [/\b(?:kuanto|quanto|cuant|cto|qnto|cuato|cuanro)\b/g, 'cuanto'], [/\bkuant(a|os|as)\b/g, 'cuant$1'],
  [/\bkual\b/g, 'cual'], [/\bkuando\b/g, 'cuando'], [/\bkon\b/g, 'con'], [/\bba\b/g, 'va'], [/\b(?:xq|pq|porq|xk)\b/g, 'por que'],
  [/\bvel\b\.?/g, 'velocidad'], [/\bacel\b\.?/g, 'aceleracion'], [/\bdist\b\.?/g, 'distancia'], [/\bfza\b\.?/g, 'fuerza'], [/\bt(?:po|mpo|iemp)\b/g, 'tiempo'], [/\bpot\b\.?/g, 'potencia'],
  [/(?<!\b(?:un|el|la|del|al) )\basta\b(?! de\b)/g, 'hasta'], [/(?<=[a-z]{3,} )d(?= (?:un|una|el|la|los|las|rozamiento|roce|friccion|fuerza|masa|altura|radio|\d+ ?(?:kg|n|m|km|cm|seg|s)\b))/g, 'de'], [/\bpa\b(?= (?:arri[bv]a|abajo|que|llegar|subir|levantar|empujar|parar)\b)/g, 'para'],
  [/\bay\b(?= (?:ro[sc]e|rozamiento|friccion|que|un|una|dos|tres)\b)/g, 'hay'],
  [/(?<![a-z])[uμ]_?(?:s|e|est)\b(?=\s*(?:=|:|de\b|es\b|\d))/g, 'coeficiente estatico'], [/(?<![a-z])[uμ]_?(?:k|c|d|cin)\b(?=\s*(?:=|:|de\b|es\b|\d))/g, 'coeficiente cinetico'], [/(\d) ?(?:por|x) hora\b/g, '$1 km/h'], [/\b(9)\.(\d{2,3})(?= ?(?:m\/s\^?2|m\/s²|n\/kg))/g, '$1,$2'],
  [/\b(?:piso|pizo)\b/g, 'suelo'], [/\bkda\b/g, 'cada'], [/\bcoef\b\.?/g, 'coeficiente'],
];

// Palabras del oficio: una de seis letras o más que difiere en UNA letra de
// estas se toma como error de tipeo («velosidad», «aseleracion»).
const OFICIO = `velocidad velocidades aceleracion distancia tiempo tiempos altura alturas fuerza fuerzas energia potencia trabajo presion momento torque frecuencia
periodo rozamiento friccion reposo frenar frenando frenado detiene detenerse detener acelera acelerar alcanza alcanzar recorre recorrer recorrio tarda demora cuanto cuanta
cuantos cuantas calcular calcula calculá hallar determinar inicial finales maxima maximo minima segundo segundos metros metro kilometros minutos newton newtons joules
angulo angulos inclinado inclinada horizontal vertical hacia arriba abajo lanza lanzar lanzado lanzada suelta soltar puente edificio terraza puentes pelota piedra
gravedad resultante desaceleracion desacelera desacelerar cinetica potencial mecanica centripeta tangencial angular circular vueltas diametro radios palanca subibaja equilibrio extremo extremos apoyos
empuja levanta levantar arrastra constante velocidades uniforme piston pistones embolo embolos superficie hidraulica prensa profundidad densidad rendimiento
motor bomba camion colectivo bicicleta ciclista avion paquete helicoptero proyectil alcance trayectoria llegar llega tocar caer cuesta rampa plano polea cuerda
tension bloque bloques cajon balde carretilla encuentran encuentro cruzan opuestos contrario contrarios sentido sentidos direccion resorte elastica estira
masa pesa persona personas segun parte sale viaja circula marcha luego despues primero primera segunda durante entre desde hasta donde cuando quiero saber`.split(/\s+/);
const OFICIO_SET = new Set(OFICIO);
// Correctas aunque se parezcan a otra de la lista.
const NO_TOCAR = new Set(['camino', 'fraccion', 'ficcion', 'trampa', 'aparte', 'puestos', 'seguidos', 'seguidas', 'sentados', 'sentadas', 'acuesta', 'acuerda', 'anular', 'informe', 'planeo', 'bombea', 'recorro', 'energica', 'parate', 'resaltante', 'marca', 'marcan', 'marcar', 'parque', 'tarde', 'tardes', 'puerta', 'puesta', 'cuenta', 'cuarta', 'parada', 'pasado', 'pesada', 'pesado', 'metodo', 'motora', 'cargas', 'cuerpo', 'puente', 'piedras',
  'recorren', 'lanzan', 'frenan', 'frenos', 'moment', 'momentos', 'alcanzan', 'sueltan', 'levantan', 'empujan', 'llegan', 'llegas', 'viajan', 'extrema', 'tensiones', 'cilindro',
  'rapida', 'rapido', 'energias', 'segunda', 'segundos', 'minuto', 'maximos', 'minimo', 'minimos', 'potencias', 'trabajos', 'trabaja', 'presiones', 'bloquea', 'pistas', 'resortes', 'poleas', 'planos', 'plana', 'rampas', 'cuestas', 'cuerdas', 'bombas', 'motores', 'pelotas', 'suelto', 'tardan', 'demoran', 'acelero', 'aceleran', 'recorrido', 'recorrida', 'horizontales', 'verticales', 'camiones', 'aviones', 'personal', 'personaje', 'sentada', 'sentado', 'contraria', 'opuesto', 'opuesta', 'encuentra', 'encontrar', 'quieto', 'quieta', 'quietos', 'quietas', 'cuarto', 'cuartos', 'cuadra', 'cuadras', 'centro', 'puentes', 'pierde', 'perdida', 'cintas', 'pesado', 'pesadas', 'caerse', 'llevar', 'llenar', 'llegue', 'llevan', 'salida', 'salidas', 'viajes', 'viajar', 'metros', 'sentir', 'masiva', 'largar', 'larga', 'altitud', 'fuerte', 'fuertes', 'radian', 'radianes', 'arrastran', 'sobre', 'planta', 'plantas', 'tractor', 'mostrar', 'primer', 'tercera', 'tercer', 'durara', 'cruzar', 'cruza', 'cambia', 'camina', 'caminar', 'partes', 'partir', 'contra']);

// Letras que se confunden al escribir de oído («velosidad», «fuersa», «tienpo»).
const SUENAN = new Set(['sc', 'sz', 'cz', 'bv', 'gj', 'mn', 'ck', 'cq', 'kq', 'iy', 'sx', 'ly', 'ei', 'ou'].flatMap(p => [p, p[1] + p[0]]));
/** ¿`a` es `b` con un solo error de tipeo? */
const esErrorDe = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) return i > 0 && (a.length >= 8 || SUENAN.has(a[i] + b[i]));
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // dos letras cambiadas de lugar
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
};
// «aselerasion», «bueltas», «yega»: escritas como suenan.
const comoSuena = w => w.replace(/h/g, '').replace(/qu/g, 'k').replace(/c(?=[ei])|z/g, 's').replace(/c/g, 'k').replace(/v/g, 'b').replace(/ll/g, 'y').replace(/g(?=[ei])/g, 'j');
const POR_SONIDO = new Map([...OFICIO, 'roce', 'hace', 'hacer', 'llegar', 'avanza', 'avanzar', 'vuelta', 'sobre', 'velocidad', 'marca'].filter(w => w.length > 3 && w !== 'hacia').map(w => [comoSuena(w), w]));
// «opuestas» frente a «opuestos», «lancen» frente a «lanzan»: la misma palabra con otra terminación.
const tronco = w => w.replace(/[aeo]([snr]?)$/, '#$1');
const corregir = t => t.replace(/[a-z]{3,}/g, palabra => {
  if (OFICIO_SET.has(palabra) || NO_TOCAR.has(palabra)) return palabra;
  const suena = POR_SONIDO.get(comoSuena(palabra));
  if (suena) return suena;
  if (palabra.length < 6) return palabra;
  let cerca = OFICIO.filter(o => o.length >= 5 && esErrorDe(palabra, o));
  // «segundso»: dos letras cambiadas de lugar antes que una letra de más.
  if (cerca.length > 1) { const mismas = cerca.filter(o => [...o].sort().join('') === [...palabra].sort().join('')); if (mismas.length) cerca = mismas; }
  // «empujar» frente a «empuja» es otra forma del verbo, no un error.
  return cerca.length === 1 && tronco(palabra) !== tronco(cerca[0]) && !cerca[0].startsWith(palabra) && !palabra.startsWith(cerca[0]) && palabra.slice(0, -1) !== cerca[0].slice(0, -1) ? cerca[0] : palabra;
});

/** Texto parejo: sin tildes, jopara y abreviaturas pasados a castellano. */
export function parejo(texto) {
  let t = limpiar(deUsted(texto));
  for (const [re, por] of CANTIDADES) t = t.replace(re, por);
  const guarani = ES_GUARANI.test(t);
  // Sufijos pegados a una unidad: «20 m/s-pe», «5 segundo-pe».
  t = t.replace(/(\d[^\s]*(?: [a-z/°^0-9]+)?)-(?:pe|me|gua|re|rehe|kue|ramo|va)\b/g, '$1').replace(/(\d ?[a-z/°^][a-z/°^0-9]*)-gui\b/g, '$1');
  if (guarani) for (const [re, por] of JOPARA) t = t.replace(re, por);
  for (const [re, por] of CHAT) t = t.replace(re, por);
  t = t.replace(/(\d\s*)(m|mts?|km) (s|h)\b(?!\w)/g, '$1$2/$3').replace(/\b(mts?|metros?)\s*x\s*(seg\w*|s)\b/g, 'm/s');
  return { t: corregir(t), guarani };
}

/* ---------- Rótulos: «masa 5», «v0 = 20», «t: 3» ---------- */

const ROTULOS = [
  ['aceleracion', 'm/s²', '(?:gravedad|g|aceleracion|desaceleracion|a)'],
  ['velocidad', 'm/s', '(?:velocidad(?: inicial| final| media| constante)?|rapidez|v0|vo|vi|vf|v1|v2|v)'],
  ['tiempo', 's', '(?:tiempo|periodo|t|t1|t2)'],
  ['masa', 'kg', '(?:masa|m|m1|m2)'],
  ['fuerza', 'N', '(?:fuerza(?: de (?:rozamiento|friccion|roce))?|rozamiento de|friccion de|f|f1|f2|fr)'],
  ['longitud', 'm', '(?:distancia|altura|radio|largo|longitud|brazo|recorre|avanza|se mueve|se desplaza|d|h|h0|r|d1|d2|x)'],
  ['angulo', '°', '(?:angulo|inclinacion|theta|θ)'],
  ['trabajo', 'J', '(?:trabajo|energia|w)'], ['potencia', 'W', '(?:potencia)'], ['frecuencia', 'Hz', '(?:frecuencia)'],
].map(([dim, unidad, re]) => ({ dim: dim === 'trabajo' ? 'energia' : dim, unidad, re: new RegExp(`(?:^|[^a-z0-9])${re}(?: es| vale)?(?: de)?\\s*[=:]?\\s*$`) }));

// Números que no son datos del problema.
const RUIDO_ANTES = /(?:ejercicio|problema|numero|nro\.?|n°|item|punto|pregunta|curso|grado|pagina|pag\.?|capitulo|unidad|tema|ruta|linea|calle|paso|inciso|figura|tabla|grupo|aula|ley|parte|intento|opcion|colectivo|kilometro|km|siempre)\s*(?:n°|numero)?\s*$/;
const RUIDO_DESPUES = /^\s*(?:anos?\b|anitos|°?\s*(?:er|ro|do|to|ta|da|ra|vo|mo)\b|\)|\.?°|° (?:curso|ley|grado|ano)|(?:ra|da|er) ley|pasos?\b|preguntas?\b|ejercicios?\b|veces que|puntos?\b|dibujos?\b)/;
// «(μ = 0,2)» y «(g = 10)» son datos; «1)» es el número de un inciso.
const ENTRE_PARENTESIS = /\((?=[^()]*[a-zθμρ])[^()]*$/;
const PALABRA_N = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20 };

/** «sale a las 8:00 y llega a las 10:30» → «sale y llega en 9000 s». Devuelve también las horas leídas, en minutos. */
function relojes(t) {
  const re = /\b(?:a |desde |hasta )?las? (\d{1,2})(?:(?::|\.| y )(\d{2}|media))?(?: ?(?:hs?|horas?|am|pm|a\.m\.|p\.m\.)\b)?(?: de la (?:manana|tarde|noche|madrugada))?/g;
  const todos = [...t.matchAll(re)].filter(m => Number(m[1]) <= 24 && (m[2] || /\bla(?:s)? \d/.test(m[0])));
  if (!todos.length) return { t, horas: [] };
  const minutos = m => { const tarde = /tarde|noche|pm|p\.m/.test(m[0]) && Number(m[1]) < 12; return (Number(m[1]) + (tarde ? 12 : 0)) * 60 + (m[2] === 'media' ? 30 : Number(m[2] ?? 0)); };
  if (todos.length === 2) {
    const delta = minutos(todos[1]) - minutos(todos[0]);
    if (delta > 0) return { horas: todos.map(minutos), t: `${t.slice(0, todos[0].index)}${t.slice(todos[0].index + todos[0][0].length, todos[1].index)}en ${delta} minutos${t.slice(todos[1].index + todos[1][0].length)}`.replace(/ {2,}/g, ' ') };
  }
  return { t: t.replace(re, 'a cierta hora'), horas: todos.length === 1 ? todos.map(minutos) : [] };
}

/* ---------- Lo que se pregunta ---------- */

const PIDE = [
  ['coeficiente', 'coeficientes?(?: de (?:rozamiento|friccion|roce))?|que (?:u|mu)\\b'],
  ['energia-cinetica', 'energias? cineticas?|\\bec\\b'], ['energia-elastica', 'energias? (?:potencial )?elasticas?'], ['energia-potencial', 'energias? potencial(?:es)?|\\bep\\b'],
  ['energia-perdida', '(?:cuanta |que )?energia (?:mecanica |cinetica |total )?(?:perdida|disipada|(?:que )?(?:se )?(?:pierd\\w+|perdio|disip\\w+|convirt\\w+ en calor|transform\\w+ en calor))'], ['energia-mecanica', 'energias? (?:mecanicas?|total(?:es)?)|\\bem\\b'],
  ['calor', '(?:cantidad de |cuanto )?calor(?! especifico)'], ['energia', '(?:cuanta )?energia|cuantos (?:joules|kwh)'],
  // «¿Cuánto le cambió la rapidez cada segundo?» nombra la rapidez y pide la aceleración.
  ['aceleracion', 'que tan rapido agarra (?:viada|velocidad)|cuanto (?:le |se )?(?:baj|sub|cambi|aument|gan|perd|pierd)\\w+(?: (?:la|su|de) (?:velocidad|rapidez))? (?:por|en|cada)(?: cada)? segundo'],
  ['velocidad-angular', '(?:velocidad|rapidez) angular|omega|ω'], ['velocidad-tangencial', '(?:velocidad|rapidez) (?:tangencial|lineal)'],
  ['velocidad-media', '(?:velocidad|rapidez) (?:media|promedio)'], ['componentes', 'componentes?(?: de (?:la )?velocidad)?|\\bvx\\b(?: y vy)?'],
  ['velocidad-inicial', '(?:velocidad|rapidez) (?:inicial|de (?:lanzamiento|salida|disparo|partida))|\\bv0\\b|\\bvi\\b'], ['velocidad-final', '(?:velocidad|rapidez) final|\\bvf\\b|(?:a )?cuanto va corriendo'],
  ['velocidad', '(?:que |cual es la |cuanta )?(?:velocidad|rapidez)(?:es)?|que tan rapido|cuan rapido|a cuanto (?:va|iba|sale|viaja|corre|llega)|cuanto rapido|a cuantos (?:km\\/h|m\\/s|kilometros por hora|metros por segundo)'],
  ['aceleracion-tangencial', 'aceleracion tangencial'], ['aceleracion-centripeta', 'aceleracion (?:centripeta|normal|radial)'], ['gravedad', '(?:aceleracion de la )?gravedad'], ['aceleracion', '(?:des)?aceleracion|cuanto (?:des)?(?:acelera|frena)\\b|cuanto se apura|que tan rapido agarra (?:viada|velocidad)|cuanto (?:le |se )?(?:baj|sub|cambi|aument|gan|perd)\\w+(?: (?:la|su|de) (?:velocidad|rapidez))? (?:por|en|cada)(?: cada)? segundo'],
  ['periodo', 'periodo|cuanto (?:tarda|demora) (?:en (?:dar|completar) )?(?:una|cada) vuelta'], ['frecuencia', 'frecuencia|cuantas (?:vueltas|revoluciones|rpm) (?:por|en un|en cada|cada) (?:minuto|segundo)|cuantos hertz|cuantas rpm'],
  ['vueltas', '(?:cuantas|numero de|cantidad de) (?:vueltas|revoluciones|giros)'],
  ['hora', 'a que hora'], ['posicion', '(?:que |la )?posicion(?: final)?\\b|coordenadas?|en que (?:km|kilometro)\\b'],
  ['tiempo', '(?:cuanto |en que |que |en cuanto )?tiempo|cuanto (?:\\w+ ){0,3}?(?:tard\\w+|demor\\w+|dur(?!ante)[ao]\\w*|permanec\\w+)|cuant[oa]s (?:segundos|minutos|horas|dias)|en cuanto\\b|a los cuantos|en que (?:dos )?(?:instantes?|momentos?|segundo)|(?<=(?:^|¿)\\s*(?:y |e |donde y )?|(?:calcul\\w*|hall\\w*|determin\\w*|decime|dime|saber|donde y) )cuando\\b|duracion'],
  ['altura-maxima', '(?:altura|altitud) (?:maxima|mayor|mas alta)|maxima altura|punto mas alto|que tan alto|cuanto (?:\\w+ )?(?:sube|subio|subira|asciende)\\b|cuantos metros (?:\\w+ )?(?:sube|subio|subira)|hasta (?:donde|que altura) (?:\\w+ )?(?:sube|subio|subira|llega|asciende|alcanza)'],
  ['altura', '(?:que |a que |de que |desde que |cual es la )?(?:altura|altitud|alto)|a cuantos metros (?:de altura|del suelo|sobre el suelo|del agua)|cuanto mide de alto'],
  ['profundidad', 'profundidad'],
  ['alcance', 'alcance(?: horizontal| maximo)?|cuanto lejos (?:\\w+ ){0,3}?(?:cae|cayo|caera|llega)|(?:a que|que) distancia horizontal|(?:donde|a que distancia|que tan lejos|cuan lejos) (?:\\w+ ){0,3}?(?:cae|cayo|caera|aterriza|toca (?:el )?suelo|pica)'],
  ['caida', 'cuanto (?:\\w+ )?(?:cae|cayo|caera|baja|bajo|bajara|desciende|descendio)\\b'],
  ['brazo', '(?:a que distancia|donde|en que (?:lugar|punto|posicion)|a cuantos (?:metros|cm|centimetros)) (?:\\w+ ){0,3}?(?:sent\\w+|sient\\w+|ubic\\w+|pon\\w+|coloc\\w+|colg\\w+|apoy\\w+|equilibr\\w+)|(?:a que distancia|a cuantos (?:metros|cm)) (?:\\w+ ){0,3}?(?:eje|apoyo|centro|pivote|punto de apoyo)|brazo'],
  ['longitud-onda', 'longitud de onda'],
  ['distancia', '(?:que |a que )?(?:distancia|desplazamiento|espacio(?: recorrido)?|recorrido|trayecto)|cuanto (?:\\w+ ){0,3}?(?:recorr\\w+|avanz\\w+|desplaz\\w+|anduvo|camin\\w+|alej\\w+|rod[ao]\\w*)|cuanto (?:\\w+ ){0,2}?(?:desvi|arrastr)\\w+|cuantos (?:metros(?! (?:cubicos|cuadrados))|kilometros|km|cm|centimetros|m)\\b(?!\\^)|que tan lejos|cuanto lejos|cuan lejos|donde (?:se )?(?:encuentran|cruzan|esta|alcanza|encontraran|cruzaran)|en que punto|longitud|largo\\b'],
  ['reacciones', 'reaccion(?:es)?|cuanto (?:\\w+ ){0,2}?(?:carga|cargan|soporta|soportan|aguanta|sostiene|sostienen|lleva)\\b(?: cada| el| la| uno)?|(?:que |cuanta )?(?:fuerza|carga|peso) (?:\\w+ ){0,3}?cada (?:un[oa]|apoyo|extremo|persona|hombre|chico|soporte|pilar|cuerda|hombro|lado)|cuanto hace cada'],
  ['fuerza-rozamiento', '(?:fuerza (?:de |del )?)?(?:rozamiento|friccion|roce)'], ['fuerza-normal', '(?:fuerza |reaccion )?normal|(?:cuanto |que )?(?:marca|indica|senala|muestra)\\w*(?: \\w+){0,2} (?:la |una |esa )?balanza|(?:que |cuanto )?(?:la |una )?balanza (?:marca|indica|senala|muestra)\\w*|peso aparente'], ['fuerza-centripeta', 'fuerza centripeta'],
  ['fuerza-neta', '(?:fuerza )?(?:neta|resultante)'], ['tension', '(?:fuerza de (?:la )?)?tension|(?:cuanto |que )?(?:marca|indica|senala|muestra)\\w*(?: \\w+){0,2} (?:el |un |ese )?dinamometro'], ['empuje', 'empuje'],
  ['momento-lineal', 'cantidad de movimiento|momento lineal|impulso|momentum'], ['torque', 'momento(?: de (?:la |una )?fuerza| neto| total)?|torque|torca'],
  ['fuerza', '(?:que |cuanta |con que |con cuanta )?fuerza(?:s)?|cuantos newtons?|cuanto (?:hay que|tiene que|debe|se debe|tengo que) (?:\\w+ )?(?:empujar|tirar|hacer)'],
  ['peso', '\\bpeso\\b|cuanto (?:\\w+ )?pesa\\w*|cuanto (?:seria|es) su peso'], ['masa', '\\bmasa\\b|cuantos (?:kilos|kg|kilogramos)'],
  ['trabajo', 'trabajo'], ['potencia', 'potencia(?: util| total)?|cuantos (?:watts?|vatios|kw|kilowatts|hp|cv)'], ['rendimiento', 'rendimiento|eficiencia'],
  ['presion', 'presion(?:es)?'],
  ['angulo', '(?:que |con que |cual es el |a que )?(?:angulo|inclinacion|peralte\\b)|a cuantos grados'],
  ['radio', 'radio'], ['diametro', 'diametro'], ['area', 'area|superficie|seccion|cuantos (?:m\\^2|metros cuadrados)'], ['densidad', 'densidad'], ['volumen', 'volumen|cuantos (?:litros|m\\^3|metros cubicos|cm\\^3)'],
  ['razon', 'cuantas veces|(?:que |cual es la )?relacion entre|que porcentaje|que (?:parte|fraccion)'], ['resorte', 'constante(?: elastica| del resorte)?'], ['estiramiento', '(?:cuanto (?:\\w+ )?(?:se )?)?(?:estir\\w+|alarg\\w+|comprim\\w+|deform\\w+)'],
  ['resistencia', 'resistencia(?: equivalente| total)?'], ['corriente', '(?:intensidad(?: de (?:la )?corriente)?|corriente)'], ['voltaje', 'voltaje|tension electrica|diferencia de potencial|cuantos voltios'],
  ['temperatura', 'temperatura'], ['caudal', 'caudal'], ['indice', 'indices?(?: de refraccion)?'],
  // Estas dos solo valen con sus datos al lado (ver `leer`): «carga» también es un peso y «cuánto hace», un tiempo.
  ['carga', '(?:que |cuanta )?(?:cantidad de )?carga(?: electrica)?|cuantos coulombs?'], ['distancia', 'cuanto (?:hace|hizo|hara)(?=\\s*(?:\\?|$|en\\b))'],
].map(([que, re], orden) => ({ que, orden, re: new RegExp(`(?<![a-z])(?:${re})`, 'g') }));

const SIMBOLO = { v0: 'velocidad-inicial', vo: 'velocidad-inicial', vi: 'velocidad-inicial', vf: 'velocidad-final', v: 'velocidad', a: 'aceleracion', t: 'tiempo', d: 'distancia', x: 'distancia', h: 'altura', f: 'fuerza', m: 'masa', w: 'trabajo', r: 'radio', fr: 'fuerza-rozamiento', ec: 'energia-cinetica', ep: 'energia-potencial', em: 'energia-mecanica', q: 'calor', i: 'corriente' };

const NOMBRE = 'velocidad(?:es)?|rapidez|aceleracion(?:es)?|desaceleracion|tiempo|distancia|desplazamiento|recorrido|altura|profundidad|fuerza|masa|peso|potencia|trabajo|energia(?: cinetica| potencial)?|presion|radio|diametro|longitud|largo|angulo|inclinacion|area|superficie|seccion|frecuencia|periodo|momento|torque|coeficiente|rozamiento|friccion|gravedad|resistencia|tension|voltaje|corriente|intensidad|carga|volumen|densidad|constante|rendimiento|temperatura|brazo';
const ADJETIVO = 'inicial|final|constante|total|maxima|minima|horizontal|vertical|media|angular|lineal|tangencial|neta|resultante|aplicada|normal|util|de (?:rozamiento|friccion|roce|frenado|lanzamiento|salida|inclinacion)|del? (?:auto|bloque|cuerpo|movil|objeto|tren|edificio|puente|piston|embolo|plano|la rampa|resorte|motor|mismo)|electrica|menor|mayor|chico|chica|grande';
// «una fuerza de F1», «la masa es M2»: dato, no pregunta.
const DADO = new RegExp(`\\b(?:${NOMBRE})(?: (?:${ADJETIVO}))* ?(?:,? ?(?:que )?(?:es|fue|era|sea|vale|mide|igual a|constante)(?: de)?|de|=|:)? ?(?:solo |unos |unas |apenas |aproximadamente |casi )?${MARCA}`, 'g');
const FIJAS = /\b(?:a|con|de|su|la|una) (?:velocidad|rapidez|aceleracion|fuerza) (?:es |sea |se mantiene )?(?:constante|uniforme)|velocidad del? (?:sonido|luz)|sin (?:rozamiento|friccion|roce)|(?:despreci\w+|ignor\w+|no hay|sin considerar|sin tener en cuenta) (?:el |la |todo )?(?:rozamiento|friccion|roce|resistencia)(?: del aire)?|resistencia del aire|punto de apoyo|al mismo tiempo|en todo momento|en (?:ese|este|ningun|algun) momento|(?:en el|al) momento de|un momento|centro de (?:masa|gravedad)|energia (?:electrica )?(?:de|del) (?:la )?(?:ande|red)|caida libre|plano inclinado|(?<!cuanto )tiempo despues|por (?:la )?(?:conservacion de la )?energias?|usando (?:la )?(?:conservacion de la )?energias?|con (?:la )?conservacion de la energia/g;
// «¿Cuál es el peso de 5 kg?»: 5 kg es la masa, y el peso es lo que se pide.
const PIDE_PESO = /(?:\bcual (?:es|seria|sera)|\bcalcul\w*|\bhall\w*|\bdetermin\w*|\bcuanto (?:es|vale|seria)|\bdame|\bdecime|\baverigu\w*|\bencontr\w*|\bobten\w*) (?:el )?$/;

// «a L2 de altura», «V1, la velocidad de un choque»: también son datos.
const DADO_ATRAS = new RegExp(`${MARCA} de (?:altura|alto|largo|longitud|profundidad|distancia|ancho|radio|diametro|area|superficie|masa|peso|fuerza)\\b|(?<=V\\d+, )la velocidad (?:de|del|a)\\b|(?<=L\\d+, )la (?:distancia|altura) (?:de|del|entre|a)\\b|(?<=F\\d+, )la fuerza (?:de|del)\\b|(?<=M\\d+, )la masa (?:de|del)\\b`, 'g');
// «energía cinética de M0 a V1»: una masa no es el valor de la energía, así que se pregunta.
const DE_QUE = [[/^(?:velocidad|rapidez)/, 'VW'], [/^(?:des)?aceleracion|^gravedad/, 'A'], [/^tiempo|^periodo/, 'T'], [/^(?:distancia|desplazamiento|recorrido|altura|profundidad|radio|diametro|longitud|largo|brazo)/, 'L'], [/^(?:fuerza|rozamiento|friccion)/, 'FX'], [/^(?:trabajo|energia)/, 'E'], [/^potencia/, 'P'], [/^presion/, 'Q'], [/^(?:momento|torque)/, 'BT']];
const compatible = m => { const letra = /([A-ZÑ])\d+$/.exec(m)?.[1], cual = DE_QUE.find(([re]) => re.test(m))?.[1]; return !letra || !cual || letra === 'X' || cual.includes(letra); };
const sinDatos = frase => [DADO, DADO_ATRAS, FIJAS].reduce((t, re) => t.replace(re, (m, ...resto) => (re !== DADO || (compatible(m) && !(/^peso de M\d/.test(m) && PIDE_PESO.test(t.slice(0, resto.find(Number.isInteger))))) ? ' '.repeat(m.length) : m)), frase);

const ORDEN = /\b(?:calcul\w*|hall\w*|determin\w*|encontr\w*|averigu\w*|obten\w*|indic\w*|resolv\w*|resuelv\w*|decime|dime|dame|digan|quiero saber|quisiera saber|necesito (?:saber|calcular|hallar)|me piden?|se pide|piden|pide|busc\w*|cual(?:es)? (?:es|son|sera|seria|fue|era))\b/;
const INTERROGA = /\b(?:cual|cuanto|cuanta|cuantos|cuantas)\b|(?:^|[,.;] ?)(?:y )?(?:a |en |de )?donde\b|\bque (?:tan |tanta |tanto )?(?:velocidad|rapidez|aceleracion|tiempo|distancia|altura|fuerza|masa|peso|trabajo|potencia|energia|presion|momento|torque|frecuencia|periodo|angulo|alcance|rapido|alto|lejos|radio|tension|profundidad|calor|resistencia|corriente|voltaje|rendimiento|coeficiente|reaccion|espacio)/;
const UNE = /(?:,|;|:|\by|\be|\bademas(?: de)?|\btambien|\bo|\b[a-e]\))\s*(?:(?:a|de|en|con|por|hasta|desde|la|el|lo|los|las|su|sus|un|una|que|cual|cuales|es|son|sera|fue|vale|valen|mide|tiene|cuanto|cuanta|cuantos|cuantas|tambien|ademas|finalmente|luego|despues|calcul\w*|hall\w*|determin\w*|encontr\w*|indic\w*|decime)\s+)*$/;

/** Magnitudes que se piden, en orden: [{ que, cola, frase }]. */
export function pedidos(s) {
  let lista = [];
  const tramos = s.replace(/¿/g, ' .¿ ').split(/(?<=\?)|(?<!\b(?:seg|kg|mts?|km|min))\.(?=\s|$)|\n/).map(x => x.trim()).filter(Boolean);
  let anteriorPide = false;
  for (const bruto of tramos) {
    const conSigno = /[¿?]/.test(bruto);
    const lista1 = /^[a-e]\)|^-\s/.test(bruto);
    const frase = sinDatos(bruto);
    // Si hay «¿», la pregunta empieza ahí; lo de antes es enunciado.
    const inicio = Math.max(0, frase.lastIndexOf('¿'));
    const orden = ORDEN.exec(frase.slice(inicio)), palabra = INTERROGA.exec(frase.slice(inicio));
    const esPregunta = conSigno || orden || palabra || lista1 || (anteriorPide && /^(?:y )?(?:el|la|los|las|su)\b/.test(bruto) && bruto.length < 60);
    if (!esPregunta) { anteriorPide = false; continue; }
    // Dónde empieza lo que se pide: la orden o la palabra interrogativa que venga primero.
    const marcas = [orden, palabra].filter(Boolean).map(m => m.index);
    const desde = inicio + (frase.includes('¿') || lista1 ? 0 : marcas.length ? Math.min(...marcas) : 0);
    const hallados = [];
    for (const { que, re, orden: prioridad } of PIDE) {
      re.lastIndex = 0;
      for (let m = re.exec(frase); m; m = re.exec(frase)) { if (!m[0]) { re.lastIndex += 1; continue; } if (m.index + m[0].length > desde) hallados.push({ que, prioridad, ini: m.index, fin: m.index + m[0].length }); }
    }
    for (const m of bruto.matchAll(/(?:^|[\s,;.(])(v0|vo|vi|vf|v|a|t|d|h|f|m|w|r|fr|ec|ep|em|x|[fdvmt][12])\s*=?\s*(?:\?|(?<=(?:cuanto|cual) (?:es|vale|seria) (?:la |el )?[a-z]\d?)(?=$| (?:para|si|en|cuando)\b))/g)) hallados.push({ que: SIMBOLO[m[1]] ?? SIMBOLO[m[1][0]], prioridad: 99, ini: m.index, fin: m.index + m[0].length - 1 });
    // «¿Cuánto vale?» se refiere a la última magnitud nombrada.
    if (!hallados.length && conSigno && /\b(?:cuanto|cual) (?:vale|es|seria|fue|sera)\b/.test(frase.slice(inicio))) {
      const previo = (x => x.replace(DADO, m => ' '.repeat(m.length)))(s.slice(0, s.indexOf(bruto.replace(/^\.?¿\s*/, '').slice(0, 12)))), nombrada = PIDE.flatMap(({ que, re }) => { re.lastIndex = 0; return [...previo.matchAll(re)].filter(m => m[0] && (que !== 'resorte' || /resorte/.test(s))).map(m => ({ que, fin: m.index + m[0].length })); }).sort((a, b) => b.fin - a.fin)[0];
      if (nombrada) hallados.push({ que: nombrada.que, prioridad: 0, ini: inicio, fin: frase.length });
    }
    // Si dos se pisan gana la más precisa: «qué fuerza normal» es la normal.
    hallados.sort((a, b) => a.prioridad - b.prioridad || b.fin - b.ini - (a.fin - a.ini));
    const limpios = [];
    for (const h of hallados) {
      const pisa = limpios.find(x => h.ini < x.fin && x.ini < h.fin);
      if (pisa) pisa.ini = Math.min(pisa.ini, h.ini); else limpios.push({ ...h });
    }
    limpios.sort((a, b) => a.ini - b.ini);
    let ultimo = null;
    for (const h of limpios) {
      const entre = ultimo ? frase.slice(ultimo.fin, h.ini) : '';
      const arranca = frase.slice(h.ini, h.fin);
      if (ultimo && !UNE.test(`${entre} `) && !(/^(?:cuant|que |a que|con que|en que|donde|en cuanto)/.test(arranca) && /(?:,|;|\by|\be)\s*(?:\w+ )?$/.test(entre))) continue;
      if (ultimo) ultimo.hasta = h.ini;
      ultimo = { que: h.que, ini: h.ini, fin: h.fin, hasta: frase.length };
      lista.push({ ...ultimo, ref: ultimo, bruto });
    }
    anteriorPide = Boolean(ultimo) || Boolean(orden);
  }
  // Sin «¿» ni «calculá»: «velocidad de un auto que recorre 100 m en 5 s» o
  // «frena en 4 s aceleracion». Vale si la magnitud abre o cierra el mensaje.
  if (!lista.length) {
    const frase = sinDatos(s);
    const sueltas = PIDE.flatMap(({ que, re }) => { re.lastIndex = 0; return [...frase.matchAll(re)].filter(m => m[0]).map(m => ({ que, ini: m.index, fin: m.index + m[0].length })); })
      // «v0 = 15 m/s» y «velocidad: 15 m/s» son datos con su nombre, no lo que se pide.
      .filter(h => !/^\s*(?:=|:|es |de )?\s*[A-ZÑ]\d/.test(s.slice(h.fin)))
      .filter(h => /^\W*(?:la |el |su )?$/.test(frase.slice(0, h.ini)) || /^\W*(?:final|total|por favor|porfa|pls|gracias)?\W*$/.test(frase.slice(h.fin)))
      .sort((a, b) => b.fin - b.ini - (a.fin - a.ini));
    if (sueltas.length) { const h = sueltas[0]; lista.push({ ...h, ref: { ...h, hasta: s.length }, bruto: s }); }
    // «se suelta una piedra, cuando llega al suelo»: sin otra pregunta, es el tiempo.
    else { const m = /\bcuando (?=(?:se )?(?:lleg|ca[ei]|toc|encuentr|cruz|alcanz|detien|par[ae]))/.exec(frase); if (m) { const h = { que: 'tiempo', ini: m.index, fin: m.index + 6 }; lista.push({ ...h, ref: { ...h, hasta: s.length }, bruto: s }); } }
  }
  const vistos = new Set();
  // «¿Qué presión hay en el fondo? La densidad del agua es 1000 kg/m³»: lo último es un dato.
  const DECLARA = /^\W*(?:[a-zñ]+ ){0,6}(?:es|son|vale|valen|sera|seria) (?:de |igual a )?[A-ZÑ]\d+\b/;
  if (lista.length > 1) lista = lista.filter((x, _, todas) => /¿/.test(x.bruto) || !DECLARA.test(x.bruto.slice(x.ref.fin, x.ref.hasta).trim()) || todas.every(y => DECLARA.test(y.bruto.slice(y.ref.fin, y.ref.hasta).trim())));
  return lista.map(({ que, ref, bruto }) => ({ que, nombre: bruto.slice(ref.ini, ref.fin), cola: bruto.slice(ref.fin, ref.hasta).trim(), antes: bruto.slice(0, ref.ini).trim(), frase: bruto }))
    .filter(p => { const clave = `${p.que}|${p.cola}`; if (vistos.has(clave)) return false; vistos.add(clave); return true; });
}

/* ---------- Lectura completa ---------- */

export const PLANETAS = [
  { id: 'luna', re: /\bluna\b/, g: 1.62, es: 'la Luna', gn: 'Jasy' }, { id: 'marte', re: /\bmarte\b/, g: 3.71, es: 'Marte', gn: 'Marte' },
  { id: 'jupiter', re: /\bjupiter\b/, g: 24.79, es: 'Júpiter', gn: 'Júpiter' }, { id: 'venus', re: /\bvenus\b/, g: 8.87, es: 'Venus', gn: 'Venus' },
  { id: 'mercurio', re: /\bmercurio\b/, g: 3.7, es: 'Mercurio', gn: 'Mercurio' }, { id: 'saturno', re: /\bsaturno\b/, g: 10.44, es: 'Saturno', gn: 'Saturno' },
];

const AIRE = '(?:(?:la |el |todo |toda |cualquier )?(?:fuerza de )?(?:rozamiento|friccion|roce|resistencia)(?: del? (?:el |la )?(?:aire|viento|suelo|piso|mesa|superficie|polea|eje))?(?: (?:con|y|ni|o) (?:de |del )?(?:el |la |los )?(?:aire|suelo|piso|rozamiento|friccion|mesa|superficie|eje|resistencia del aire))?|(?:el |la presencia del )aire)';
const SIN_ROZAMIENTO = new RegExp(`(?:,? ?(?:si )?(?:se )?(?:puede |podes )?(?:despreci\\w+|ignor\\w+)|\\bsin(?: (?:considerar|tener en cuenta|contar|que haya))?|\\bno (?:hay|existe|se considera|consideres|consideramos|tengas en cuenta|actua)|\\blibre de|\\ben ausencia de) ${AIRE}\\b|\\b${AIRE} (?:es |se considera |se supone |son )?(?:despreciable|nul[oa]|insignificante)`, 'g');
const LISA = /\b(superficie|mesa|piso|suelo|pista|plano|rampa|hielo|horizontal) (?:muy |perfectamente |totalmente )?(?:lis[oa]|pulid[oa])\b/g;
/** Marca que queda en el texto donde decía «sin rozamiento». */
export const LISO = /\(liso\)/;
// El rozamiento también se dice sin nombrarlo: «piso áspero», «sobre la arena», «el piso lo frena».
const ASPERO = /\b(?:rugos|asper|raspos|irregular)\w*|\braspa(?:n|ba)?\b|\broza(?:n|ba|ndo)?\b|\b(?:sobre|en|por) (?:la |el |una? )?(?:arena|pasto|cesped|barro|ripio|alfombra|empedrado)\b|\b(?:piso|suelo|camino|calle|sobre) (?:de )?tierra\b|\b(?:el|la) (?:aire|piso|suelo|superficie|pasto|agua|viento|mesa|arena|barro|camino|calle|ripio|tierra)(?: y (?:el|la) \w+)? (?:lo|la|los|las|le|me|nos|te) (?:frena|retiene|ataja|hace resistencia|tira\w* (?:para|hacia) atras|hace fuerza en contra)\w*|\botro tanto en contra\b/;
const SE_RESISTE = /\bse (?:le )?resist\w+|\bhace fuerza para (?:el otro lado|atras)/;

/** Ayudas que trae el enunciado: «sen 37° = 0,6», «π = 3,14», «1 CV = 735 W». */
function ayudas(texto) {
  const extra = { trig: null, pi: null, equivale: [], raro: false };
  let t = texto.replace(/(?:\(|\b(?:usa|use|usar|toma|tomar|tome|considera\w*|dato|datos|siendo|sabiendo que|con|donde)\b:? ?)?\b(sen|sin|cos|tan|tg) ?\(?(\d+(?:,\d+)?) ?°?\)? ?(?:=|≈|es|igual a) ?(\d?[.,]\d+|1)(?![\d])\)?(?: ?(?:,|;|y|e)(?= ?(?:sen|sin|cos|tan|tg)\b))?/g, (m, f, a, v) => {
    const op = f === 'sin' ? 'sen' : f === 'tg' ? 'tan' : f, angulo = Number(a.replace(',', '.')), valor = Number(v.replace(',', '.').replace(/^\./, '0.'));
    const real = { sen: Math.sin, cos: Math.cos, tan: Math.tan }[op](angulo * Math.PI / 180);
    if (Math.abs(real - valor) > 0.012) { extra.raro = true; return m; }
    (extra.trig ??= {})[`${op}${angulo}`] = valor;
    return ' ';
  });
  t = t.replace(/\(?(?:(?:usa|use|usar|toma|tomar|tome|considera\w*|con)\b:? ?)?(?:π|\bpi\b) ?(?:=|≈|como|igual a) ?(3[.,]1\d*)\)?/g, (m, v) => { extra.pi = Number(v.replace(',', '.')); return ' '; });
  // «1 CV = 735 W», «(1 h = 3600 s)».
  t = t.replace(/\(?(?<![\d.,])\b1 ?([a-z][a-z³²/]*(?: de agua)?) ?(?:=|equivale a|son|es igual a|pesa) ?(\d[\d.,]*) ?([a-z][a-z³²/]*)\)?/g, (m, u1, n, u2) => {
    const a = unidadPorNombre(u1.replace(/ de agua$/, '')), b = unidadPorNombre(u2), valor = valorDeCifra(n).valor;
    if (!a || !b || !Number.isFinite(valor)) return m;
    extra.equivale.push({ de: a, a: b, factor: valor * b.factor });
    return ' ';
  });
  return { t, extra };
}

/** «del km 32 al km 92» → «recorre 60 km»: dos mojones son una distancia. */
function mojones(t) {
  const todos = [...t.matchAll(/\b(?:por |en |desde |hasta |del? |al? )?(?:el )?(?:km|kilometro) (\d+(?:,\d+)?)\b(?! ?[a-z]*\/)/g)];
  if (todos.length !== 2 || /en que (?:km|kilometro)/.test(t)) return t;
  const [a, b] = todos.map(m => Number(m[1].replace(',', '.')));
  return `${t.slice(0, todos[0].index)}${t.slice(todos[0].index + todos[0][0].length, todos[1].index)} recorre ${String(Math.abs(b - a)).replace('.', ',')} km ${t.slice(todos[1].index + todos[1][0].length)}`.replace(/ {2,}/g, ' ');
}

// Se cuentan pero no cambian la cuenta («dos amigos ven caer una piedra»).
export const INOFENSIVO = /^(?:amigos|amigas|companeros|companeras|estudiantes|alumnos|alumnas|hermanos|hermanas|primos|chicos|chicas|personas|manos|cifras|decimales|digitos|datos|preguntas|partes|pisos|ruedas|puertas|asientos|pasajeros|plazas|cuadras|cilindros|cambios|marchas|anos|goles|jugadores|hinchas|testigos)$/;

/**
 * Lee un enunciado. Devuelve el texto con marcas (`s`), los datos (`qs`), los
 * números que no se entendieron (`sueltos`), lo que se pide (`pide`) y avisos.
 */
// «¿a y T?», «¿F2?»: la pregunta son símbolos. Acá todavía se distingue la T
// (tensión o período) de la t (tiempo).
const EN_PALABRAS = { a: 'aceleracion', v: 'velocidad', v0: 'velocidad inicial', vf: 'velocidad final', t: 'tiempo', d: 'distancia', x: 'distancia', h: 'altura', H: 'altura', F: 'fuerza', N: 'fuerza normal', m: 'masa', Ec: 'energia cinetica', Ep: 'energia potencial', Em: 'energia mecanica', W: 'trabajo', M: 'momento de la fuerza', f: 'frecuencia', 'ω': 'velocidad angular', ac: 'aceleracion centripeta', Fc: 'fuerza centripeta', fr: 'fuerza de rozamiento', 'μ': 'coeficiente de rozamiento', r: 'radio' };
const enPalabras = texto => String(texto ?? '').replace(/([¿:.]\s*)((?:[A-Za-zωμ][a-z0-9₀]?)(?:\s*(?:,|\by\b|\be\b)\s*(?:[A-Za-zωμ][a-z0-9₀]?)){0,3})(?=\s*\?)/g, (todo, antes, lista) => {
  const partes = lista.split(/\s*(?:,|\by\b|\be\b)\s*/).map(x => x.replace('₀', '0'));
  const palabras = partes.map(x => EN_PALABRAS[x] ?? (x === 'T' ? (/cuerda|hilo|soga|polea|cuelg|atad/i.test(texto) ? 'tension' : /gir[ao]|vuelta|rpm|circular|rad\/s|radio/i.test(texto) ? 'periodo' : null) : x === 'P' ? (/tiempo|segundo|trabajo|\bJ\b|\bW\b/i.test(texto) ? 'potencia' : /m²|cm²|area|superficie/i.test(texto) ? 'presion' : 'peso') : null));
  return palabras.every(Boolean) ? `${antes}${palabras.join(' y ')}` : todo;
});

export function leer(texto) {
  const { t: base, guarani } = parejo(enPalabras(texto).slice(0, 4000));
  const { t: conAyudas, extra } = ayudas(base);
  const { t: sinReloj, horas } = relojes(conAyudas), t = mojones(sinReloj).replace(/ {2,}/g, ' ');
  const qs = cantidades(t);
  const antes = q => t.slice(Math.max(0, q.desde - 60), q.desde), despues = q => t.slice(q.hasta, q.hasta + 60);
  const poner = (q, dim, unidad, factor = 1) => Object.assign(q, { dim, unidad, si: q.valor * factor, supuesta: true });

  qs.forEach((q, i) => {
    // «2.° curso»: no es un ángulo.
    if (q.dim === 'angulo' && /^\s*(?:curso|grado|ano|ley|semestre|trimestre|etapa|parcial)\b/.test(despues(q)) || q.dim === 'angulo' && /\b(?:curso|grado|seccion|ano) ?:? *$/.test(antes(q))) { q.ruido = true; return; }
    // «¿a qué distancia de la de 30?»: nombra un dato que ya se dio.
    if (q.dim === null && /\b(?:la|el|las|los) de\s*$/.test(antes(q))) { const x = qs.slice(0, i).find(y => y.dim && !y.ruido && Math.abs(y.valor - q.valor) < 1e-9); if (x) { q.espejo = x; return; } }
    // «se tira del de 3 kg»: es el bloque que ya se nombró.
    if (q.dim === 'masa' && /\b(?:del|al|el|la|sobre el)(?: (?:bloque|cuerpo|carro|cajon))? de\s*$/.test(antes(q)) && /unid|contacto|cuerda|atad|junt/.test(t)) { const x = qs.slice(0, i).find(y => y.dim === 'masa' && !y.ruido && Math.abs(y.si - q.si) < 1e-9); if (x) { q.espejo = x; return; } }
    // «1.025 g/cm³»: nada en la Tierra pesa mil veces más que el agua; ese punto es una coma.
    if (q.unidad === 'g/cm³' && q.miles && q.valor > 50) { q.valor /= 1000; q.si /= 1000; }
    // «pintado hace 2 días»: no es el tiempo del movimiento.
    if (q.dim === 'tiempo' && /\bhace\s*$/.test(antes(q)) && /dia|semana|mes|ano/.test(q.texto + despues(q).slice(0, 8))) { q.ruido = true; return; }
    // «en un día hace 41 °C»: cuándo, no cuánto dura.
    if (q.dim === 'tiempo' && /\ben\s*$/.test(antes(q)) && /^\s*(?:(?:de|muy|bastante|normal|cualquiera) (?:\w+ )?)?(?:hace|hizo|hacia|calor|frio|la temperatura|verano|invierno)\b/.test(despues(q))) { q.ruido = true; return; }
    // «con 40 litros de nafta en el tanque»: adorno, salvo que pregunten por el consumo.
    if (q.dim === 'volumen' && /^\s*(?:de )?(?:nafta|combustible|gasoil|diesel|naftero)/.test(despues(q)) && !/consum|gast|rend|energia|calor|litros? por/.test(t)) { q.ruido = true; return; }
    // «va a 20 ms»: nadie viaja a 20 milisegundos; quiso escribir m/s.
    if (q.unidad === 'ms' && /(?:\ba|velocidad\w*(?: \w+)?|rapidez|con|va|iba|de|hasta|desde)\s*$/.test(antes(q)) && !/(?:tarda|dura|durante|en)\s*$/.test(antes(q))) poner(q, 'velocidad', 'm/s');
    if (q.dim !== null) { const eq = extra.equivale.find(e => e.de.ver === q.unidad && e.a.dim === q.dim); if (eq) q.si = q.valor * eq.factor; return; }
    const a = antes(q), d = despues(q);
    // «modelo 2015», «en 2019»: un año, no un dato.
    if (Number.isInteger(q.valor) && q.valor >= 1800 && q.valor <= 2100 && !q.miles && /\b(?:modelo|ano|en|desde|del?|hasta)\s*$/.test(a) && !/^\s*[a-z]{4,}s\b/.test(d)) { q.ruido = true; return; }
    if (RUIDO_ANTES.test(a) || (RUIDO_DESPUES.test(d) && !(/^\s*\)/.test(d) && ENTRE_PARENTESIS.test(a)))) { q.ruido = true; return; }
    // «rozamiento de 0,3», «roza 0,3»: sin unidad y menor que uno es el coeficiente, no una fuerza.
    if (q.valor > 0 && q.valor < 1 && !/^\s*n\b/.test(d) && !/\bfuerza (?:de |del )?(?:rozamiento|friccion|roce)(?: \w+){0,3}\s*[=:]?\s*$/.test(a) && /\b(?:rozamiento|friccion|roce)(?: \w+){0,2}\s*[=:]?\s*$|\broza(?:n|ba|ndo)?(?: con| a)?\s*$/.test(a)) { q.dim = 'coeficiente'; return; }
    // «n = 1,5» hablando de luz: el índice de refracción.
    if (/\bluz\b|refrac|\brayo/.test(t) && /\bn\d?\s*[=:]\s*$|\bindices?(?: de refraccion)?(?: (?:del?|de la) \w+)?(?: (?:es|vale|de|=|igual a))?(?: de)?\s*$/.test(a)) { q.dim = 'indice'; return; }
    // «de 36 a 72 km/h», «fuerzas de 30 y 40 N»: comparten la unidad.
    const otra = qs[i + 1];
    if (otra?.dim && /^\s*(?:a|y|e|o|u|hasta|,|-)\s*$/.test(t.slice(q.hasta, otra.desde))) { Object.assign(q, { dim: otra.dim, unidad: otra.unidad, si: q.valor * (otra.valor ? otra.si / otra.valor : 1), heredada: true }); return; }
    // «va a 90»: esa «a» no es la aceleración.
    const esPreposicion = /[a-z]{2,} a(?: (?:unos|casi))?\s*$/.test(a) && !/\b(?:datos|con|kg|km|seg|min|metros|segundos) a\s*$/.test(a);
    // «acelera a 2», «frena a 5 hasta parar»: en la escuela eso siempre son m/s² (y se avisa).
    if (/\b(?:des)?(?:aceler(?:a|o|aba|ando)|fren(?:a|o|aba|ando)) (?:a|con)\s*$/.test(a) && !/^\s*(?:en|a los|al cabo)\b/.test(d) && !/^\s*[a-z]{1,3}\b(?<!\b(?:y|e|si|en|de|por|du|has|se|su))/.test(d)) { poner(q, 'aceleracion', 'm/s²'); return; }
    const rotulo = ROTULOS.find(r => r.re.test(a) && !(esPreposicion && r.dim === 'aceleracion')) ?? (/\b(?:lanz|tir[aoe]|arroj|dispar|pate)\w*(?: \w+){0,4} (?:con|a)\s*$/.test(a) && !/^\s*[a-z]/.test(d) ? { dim: 'velocidad', unidad: 'm/s' } : null);
    if (rotulo) { poner(q, rotulo.dim, rotulo.unidad); return; }
    if (/(?:coeficiente(?: \w+){0,5}|\bu|\bmu)\s*(?:=|:|de|es|es de)?\s*$/.test(a) && q.valor >= 0 && q.valor < 3) { q.dim = 'coeficiente'; }
  });
  // «0» y «10» delante de una unidad compartida más lejos («10, 20 y 30 N»).
  for (let i = qs.length - 3; i >= 0; i -= 1) if (qs[i].dim === null && !qs[i].ruido && qs[i + 1].heredada && /^\s*,\s*$/.test(t.slice(qs[i].hasta, qs[i + 1].desde))) Object.assign(qs[i], { dim: qs[i + 1].dim, unidad: qs[i + 1].unidad, si: qs[i].valor * (qs[i + 1].valor ? qs[i + 1].si / qs[i + 1].valor : 1), heredada: true });

  // En la pregunta se suele repetir un dato («¿…el bloque de 5 kg?», «a los
  // 10 s»): es el mismo, no otro.
  const pregunta = t.search(/¿|\b(?:calcul|hall|determin|averigu|encontr)\w*|\b(?:cual|cuanto|cuanta|cuantos|cuantas)\b|\bque (?:velocidad|rapidez|aceleracion|fuerza|distancia|altura|tiempo|energia|trabajo|potencia|presion)/);
  const repite = (q, previo) => pregunta >= 0 && q.desde > pregunta && previo.desde < pregunta && previo.dim === q.dim && Math.abs(previo.si - q.si) <= 1e-9 * Math.abs(q.si)
    && /\b(?:el|la|los|las|al|del|esos|esas|ese|esa|dich[oa]s?)(?: \w+){0,4}\s*$/.test(antes(q)) && !/\b(?:otr[oa]s?|segund[oa]|siguientes?|ultim[oa]s?|proxim[oa]s?|cada)\b/.test(antes(q).slice(-35));
  let s = '', fin = 0;
  const datos = [];
  for (const q of qs) {
    s += t.slice(fin, q.desde); fin = q.hasta;
    if (q.ruido) { s += ' '; continue; }
    if (q.espejo?.marca) { s += ` ${q.espejo.marca} `; continue; }
    const mismo = q.dim !== null && datos.find(previo => repite(q, previo));
    if (mismo) { s += ` ${mismo.marca} `; continue; }
    const letra = q.dim === 'coeficiente' || q.dim === null ? 'X' : LETRA[q.dim] ?? 'X';
    q.id = datos.length; q.marca = `${letra}${q.id}`; q.letra = letra;
    datos.push(q); s += ` ${q.marca} `;
  }
  s = (s + t.slice(fin)).replace(SIN_ROZAMIENTO, ' (liso) ').replace(LISA, '$1 (liso)').replace(ASPERO, '$& (aspero)').replace(SE_RESISTE, '$& (resiste)').replace(/\s+/g, ' ').replace(/ ([,.;:?])/g, '$1').trim();
  if (guarani) {
    s = s.replace(/(L\d+)(?: de)?(?: altura| alto)?(?: guive|-gui)\b/g, 'desde $1 de altura').replace(/(T\d+) (?:aja|pukukue)\b/g, 'durante $1').replace(/(T\d+) (?:rire|pasa rire)\b/g, 'a los $1')
      .replace(new RegExp(`(${MARCA}) (?:reheve|rehe|ndive)\\b`, 'g'), 'con $1').replace(new RegExp(`(${MARCA}) (?:peve|meve)\\b`, 'g'), 'hasta $1');
  }

  // «3 cajas de 20 kg», «dos hombres empujan con 200 N cada uno»: se multiplica.
  const contadores = [];
  const nEn = m => (/^X\d+$/.test(m) ? datos[Number(m.slice(1))]?.valor : PALABRA_N[m]);
  for (const m of s.matchAll(/\b(X\d+|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte) ([a-z]{3,}s)\b/g)) {
    if (/^(?:tiempos|instantes|momentos|respuestas|soluciones|veces|mas|menos|segundos|metros|kilos|minutos|horas|dias|es|pasos|casos|preguntas|lados|sentidos|ejes|formas|maneras)$/.test(m[2])) { if (/^(?:veces)$/.test(m[2])) contadores.push({ n: nEn(m[1]), que: 'veces', marca: m[1] }); continue; }
    contadores.push({ n: nEn(m[1]), que: m[2], marca: m[1], pos: m.index, inofensivo: INOFENSIVO.test(m[2]) && !/^ (?:(?:\w+ )?de (?:masa )?M\d|que pesan|iguales|identic\w+|empuj\w+|tir\w+|juntas|levant\w+|carg\w+|sostien\w+)|\bcada (?:un[oa]|persona)/.test(s.slice(m.index + m[0].length)) });
  }
  // «¿Hasta dónde llega?» de un tiro con ángulo es el alcance, no la altura.
  const hay = letra => datos.some(q => q.letra === letra);
  const pide = pedidos(s).filter(p => (p.que !== 'carga' || hay('I')) && (!/^cuanto h(?:ace|izo|ara)$/.test(p.nombre) || (hay('V') && hay('T')))), conAngulo = (datos.some(q => q.letra === 'G') || /\bhorizontal\b/.test(s)) && !/\bplano\b|\brampa\b|\bpendulo\b/.test(s);
  for (const p of pide) if (conAngulo && p.que === 'altura-maxima' && /^hasta donde (?:\w+ )?(?:llega|alcanza)/.test(p.nombre)) p.que = 'alcance';
  const lectura = {
    t, s, datos: null, contadores, guarani, horas,
    sueltos: datos.filter(q => q.dim === null),
    planeta: PLANETAS.find(p => p.re.test(t)) ?? null,
    trig: extra.trig, pi: extra.pi, raro: extra.raro, equivale: extra.equivale, sinRoz: LISO.test(s),
    relacion: /\b(?:doble|triple|mitad|cuadruple|tercera parte|cuarta parte|(?:X\d+|dos|tres|cuatro|cinco|seis|ocho|diez|varias|muchas) veces|tercio|(?:se )?(?:duplic|triplic|cuadruplic)\w*)\b/.test(s),
    pide,
    /** Datos de una magnitud, en orden de aparición. */
    de: letra => datos.filter(q => q.letra === letra && !q.ruido),
    /** Texto alrededor de un dato (con marcas). */
    antes: (q, n = 45) => { const i = s.search(new RegExp(`\\b${q.marca}\\b`)); return s.slice(Math.max(0, i - n), i); },
    despues: (q, n = 45) => { const i = s.search(new RegExp(`\\b${q.marca}\\b`)) + q.marca.length; return s.slice(i, i + n); },
    dato: marca => datos[Number(String(marca).slice(1))],
    hay: re => re.test(s),
    /** Cambia el texto leído (para seguir la charla sobre el mismo problema). */
    retocar(fn) { s = fn(s).replace(/\s+/g, ' ').trim(); lectura.s = s; lectura.sinRoz = LISO.test(s); },
    /** Saca un dato que ya no vale. */
    quitar(q, enSuLugar = ' ') { q.ruido = true; lectura.retocar(x => x.replace(new RegExp(`(?:\\b(?:a|de|con|formando|en)\\b ?(?:un angulo de ?)?)?\\b${q.marca}\\b(?: (?:de|con|sobre|respecto de) la horizontal)?`), enSuLugar)); lectura.datos = datos.filter(x => !x.ruido); },
    /** Suma datos de otro mensaje; devuelve su texto con las marcas nuevas. */
    sumar(otra, nuevos, texto = otra.s) {
      let extra = texto;
      for (const q of nuevos) { const id = datos.length, marca = `${q.letra}${id}`; datos.push({ ...q, id, marca }); extra = extra.replace(new RegExp(`\\b${q.marca}\\b`, 'g'), `§${marca}`); }
      extra = extra.replace(/§/g, '');
      lectura.retocar(x => `${x.replace(/[.?]*$/, '')}. ${extra}`);
      lectura.datos = datos.filter(x => !x.ruido); lectura.t = `${lectura.t}. ${otra.t}`;
      return extra;
    },
  };
  // Un contador escrito en cifras deja de ser un número suelto: queda como contador.
  for (const c of contadores) if (/^X\d+$/.test(c.marca)) {
    lectura.sueltos = lectura.sueltos.filter(q => q.marca !== c.marca);
    if (c.inofensivo) lectura.dato(c.marca).ruido = true;
  }
  lectura.datos = datos.filter(q => !q.ruido);
  return lectura;
}
