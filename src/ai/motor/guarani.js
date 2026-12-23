// Guaraní y jopara. La app habla jopara primero, así que un enunciado en
// guaraní se tiene que entender igual de bien que uno en castellano. Acá se
// pasan a castellano los números, las palabras y los giros más comunes; y si
// queda una palabra en guaraní que nadie tradujo, se avisa (`sinEntender`): esa
// palabra puede ser «no llega», «la mitad» o «vuelve», y con eso pendiente el
// motor no da ningún número.
import { leerUnidad, limpiar } from './numeros.js';

export const ES_GUARANI = /\b(?:petei\w*|mokoi\w*|mbohapy|ose|osevo|oho|ohovo|oguahe\w*|mbovy\w*|mboy\w*|mba'?e\w*|oguereko|areko|reheve|guive|peve|meve|upei|upe|rire|jave|ojupi|oguejy|ho'?a|opoi|ojepoi|omombo|ojemombo|ojoko|ojejoko|opyta|i?pohyi\w*|yvate|mombyry|i?pya'?e\w*|aravo|ndaipori|oipuru|ohupi|omyana|omongu'?e|ojere|ita|mita|karai|ojotopa|mokoive|ambue|oi|oguapy|aja|ejapo|ecalcula|ehai|aikuaase|moopa|moo|araka'?e\w*|niko|piko|hina|ha'?e|che|nde|ko'?a|umi|gotyo)\b|[a-z](?:-(?:pe|me|gui|gua|kuera|re|rehe)|'yre)\b/;

// Números en guaraní: mokõi 2, mokõipa 20, mokõisa 200, «mokõipa po» 25.
const UNIDADES_GN = { petei: 1, mokoi: 2, mbohapy: 3, irundy: 4, po: 5, potei: 6, pokoi: 7, poapy: 8, porundy: 9 };
const NUMEROS_GN = { ...UNIDADES_GN, pa: 10, patei: 11, pakoi: 12, paapy: 13, parundy: 14, papo: 15, sa: 100, su: 1000, ...Object.fromEntries(Object.entries(UNIDADES_GN).slice(1).flatMap(([w, n]) => [[`${w}pa`, n * 10], [`${w}sa`, n * 100], [`${w}su`, n * 1000]])) };
export const UNO_GN = [...Object.keys(UNIDADES_GN), 'pa'].join('|'), NUMERAL_GN = Object.keys(NUMEROS_GN).sort((a, b) => b.length - a.length).join('|');
/** «mokoipa po» → 25; null si no es un solo número bien formado. */
export function deGuarani(texto) {
  let total = 0, tope = Infinity;
  for (const w of texto.split(' ')) { const n = NUMEROS_GN[w]; if (!n || n >= tope) return null; total += n; tope = 10 ** Math.floor(Math.log10(n)); }
  return total || null;
}

export const JOPARA = [
  // Números de seis en adelante («mokõipa metro», «popa kilo»), solo delante de lo que miden.
  [new RegExp(`\\b(?:${NUMERAL_GN})(?: (?:${NUMERAL_GN}))*(?= (?:vece|jey|vuelta|aravo)|( [a-z/°]))`, 'g'), (m, unidad, pos, todo) => { const n = deGuarani(m); return n === null || (/^(?:petei|mokoi|mbohapy|irundy|po|pa)$/.test(m) && !/^ (?:vece|jey)/.test(todo.slice(pos + m.length))) || (unidad && !leerUnidad(todo.slice(pos + m.length))) ? m : String(n); }],
  [/\b(\d+) (?:vece|jey)\b/g, '$1 veces'], [/\b(?:kada|cada) petei\b/g, 'cada uno'], [/\bkada\b/g, 'cada'], [/\bpeteitei\b/g, 'cada uno'], [/\bmokoive(?:va)?\b/g, 'ambos'],
  // Palabras castellanas escritas a la guaraní.
  [/\bk(arret\w+|arr[oi]\w*|amion\w*|ole[ck]tivo\w*|aja(?:s|kuera)?|uerda\w*|uerpo\w*|able\w*|urva\w*|amino\w*|ancha\w*)\b/g, (_, r) => `c${r.replace('ktivo', 'ctivo')}`],
  // Verbos que se usan de varias maneras: los aclara la unidad que sigue.
  [/\bo(?:ne)?muna\b(?=[^.?]{0,40}\d ?(?:n|newtons?)\b)/g, 'empuja'], [/\bonembotove\b(?=[^.?]{0,40}\d ?(?:n|newtons?)\b)/g, 'empuja'], [/\bonemboja\b(?= ?(?:a |con )?\d[\d.,]* ?(?:m\/s|km\/h))/g, 'lanza'], [/\b(resorte)\b((?: [a-z0-9]+){0,3}?) onemboyvate\b/g, '$1$2 se estira'], [/\bonemboyvate\b/g, 'levanta'],
  [/\bonemombo\b((?: \w+){0,3}?) yvate gotyo\b/g, 'lanza$1 hacia arriba'], [/\bonemombo\b((?: \w+){0,3}?) (?:yvy|iguy) gotyo\b/g, 'lanza$1 hacia abajo'], [/\bonemombo\b/g, 'lanza'], [/\bo(?:ne)?mbopya'?e(?:ve)?\b/g, 'acelera'],
  [/\b(?:i?pohyiva|opesava)\b/g, 'que pesa'], [/\bohova\b/g, 'que va'], [/\bohoma\b/g, 'ya recorrio'], [/\byvy ?-?gui\b/g, 'desde el suelo'], [/\b(?:ij)?apytepe\b/g, 'entre'], [/\baka?tua gotyo\b/g, 'hacia la derecha'], [/\basu gotyo\b/g, 'hacia la izquierda'],
  // «Osẽ 8 aravo-pe ha og̃uahẽ 10 aravo-pe», «ka’aru 2-pe»: son horas del reloj, no cuánto dura.
  [/\b(?:ka'aru|pyhareve|pyhare|asaje)(?:-?pe)? (\d{1,2})(?:-?pe)?\b/g, 'a las $1'],
  [/\bmichiva(?:-?pe)?\b/g, 'el chico'], [/\btuichava(?:-?pe)?\b/g, 'el grande'], [/\b(?:el chico|el grande) (?=el (?:chico|grande)\b)/g, ''],
  // Lo que niega: sin esto, «ndoku’éi» (no se mueve) se leería como si nada.
  [/\b(?:ndo|no)(?:ku'?ei|myi|nemongu'?ei|nemyi)(?:ri)?\b/g, 'no se mueve'], [/\bndo(?:frenai|jokoi)(?:ri)?\b/g, 'no frena'], [/\bndopytai(?:ri)?\b/g, 'no se detiene'], [/\bndo(?:hundiri|pahundiri)\b/g, 'no se hunde'],
  // Mitades, comparaciones y lo que queda.
  [/\bmbyte (minutos?|segundos?|metros?|kilometros?|kilos?|litros?)\b/g, 'medio $1'], [/\b(?:tape )?mbytepe (?:oi|ohasa|oguahe)(?:ta)?(?: jave| ramo| vove)?\b/g, 'va por la mitad del camino'], [/\btape mbyte(?:-?pe)?\b/g, 'la mitad del camino'], [/\bi?mbytekue\b/g, 'la mitad'], [/\bmbytepe\b/g, 'en el medio'], [/\bmbyte\b/g, 'mitad'],
  [/\bhetave\b/g, 'mas'], [/\b(?:sa'ive|mbovyve)\b/g, 'menos'], [/\btuichave\b/g, 'mayor'], [/\bmichive\b/g, 'menor'], [/\bi?pya'?eve\b/g, 'mas rapido'], [/\bmbegu[ei]ve\b/g, 'mas lento'], [/\bi?pohyive\b/g, 'mas pesado'], [/\byvateve\b(?! gotyo)/g, 'mas alto'], [/\bmombyryve\b/g, 'mas lejos'], [/\b(?:hi')?aguive\b/g, 'mas cerca'],
  [/\bhemby(?:va|ta)?(?: chupe)?\b/g, 'le quedan'], [/\bofalta(?:va)?(?: chupe)?\b/g, 'le faltan'], [/\bonondive(?:pa|pava)\b|\bopava(?:ve|vete)\b|\bmokoivepa\b|\bopaite(?:va)?\b/g, 'en total'],
  // Ir y volver.
  [/\boho ha ou(?: jey)?\b/g, 'va y vuelve'], [/\bou ?jey(?:vy)?\b/g, 'vuelve'], [/\bonepyru ?hague(?:pe)?\b/g, 'al punto de partida'], [/\bjey\b/g, 'otra vez'], [/\bou\b/g, 'viene'],
  // El agua que lleva.
  [/\bysyry (?:ndive|gotyo|rupive)\b/g, 'a favor de la corriente'], [/\bysyry (?:rovai|rovake|contra)\b/g, 'contra la corriente'],
  // Medidas: «100 m puku» (de largo), «100 m ipe» (de ancho), «5 segundo rire» (después de 5 s).
  [/\b(\d[\d.,]* ?(?:cm|mm|km|m|metros?)) i?pe(?:kue)?\b/g, '$1 de ancho'], [/\b(\d[\d.,]* ?(?:cm|mm|km|m|metros?)) i?puku(?:kue)?\b/g, '$1 de largo'], [/\bi?puku (?=\d)/g, 'de largo '],
  [/\b(\d[\d.,]* ?(?:segundos?|minutos?|horas?|seg|min|s|h)) (?:upe )?rire\b/g, 'despues de $1'],
  // Palancas: ahí «ojejoko» es estar apoyado, no frenar.
  [/\b(regla|barra|tabla|viga|palanca|varilla)((?: [a-z0-9]+){0,5}?) (?:ojejoko|ojejagarra)\b/g, '$1$2 apoyada'],
  [/\bmboype (?:oi )?yvate\b/g, 'a que altura esta'], [/\bmboype\b/g, 'a cuanto'], [/\bmba'?e yvate(?:-?pe|kuepe)\b/g, 'a que altura'],
  [/\b(?:mokoi|dos) (?:mita|karai|kuimba'?e|kunakarai|jagua|kavaju)(?:kuera)?\b/g, 'dos chicos'],
  [/\bon?e?m?boguejy\b/g, 'baja'], [/\bonemyana\b/g, 'se empuja'], [/\b(?:ojem?|o)?m?botyryry\b/g, 'arrastra'], [/\b(?:onembo|o)gueraha\b/g, 'lleva'], [/\bohasapa(?:ite)?\b/g, 'termina de pasar'], [/\boveve(?:vo)?\b/g, 'vuela'], [/\bomba'?apo\b/g, 'funciona'], [/\bhendy\b/g, 'esta encendido'], [/\boipuru\b/g, 'usa'], [/\bhapykue(?:ri)?(?:gua)?\b/g, 'detras'], [/\b[th]enonde(?:-?pe)?\b/g, 'adelante'],
  // Hacia dónde: juntos, enfrentados, uno para cada lado.
  [/\bpetei (?:hendape|henda-?pe|gotyo|hendaite-?pe)\b/g, 'en el mismo sentido'], [/\b(?:ojovai|hovai|ojuehe)\b/g, 'en sentidos opuestos'], [/\b(?:ojotopa|ojojuhu)(?:ta)?\b/g, 'se encuentran'], [/\b(\d[\d.,]* ?(?:km|m|metros?|kilometros?)) ipa'?u(?:gua|me)?\b/g, 'separados $1'],
  [/\b(?:oity|ojeity|omombo|ojemombo)\b((?: \w+){0,3}?) yvy(?:-?pe)\b/g, 'lanza$1 hacia abajo'], [/\baity\b/g, 'tira'], [/\bopo\b/g, 'salta'], [/\bita\b/g, 'piedra'], [/\bykua(?=-?pe\b|\b)/g, 'pozo'], [/\bonembojere\b/g, 'gira'],
  [/\bopyta(?:ha|hague)?(?:-?gui| guive)\b/g, 'desde el reposo'],
  [/\b(\d[\d.,]* ?(?:n|newtons?)) (rozamiento|friccion|roce)\b/g, '$1 de $2'], [/\b(?:ojoavy|onembojoavy|onembojoavyta|ojoavyta|ojojavy)\b/g, 'se separan'], [/\bonondive\b/g, 'juntos'], [/\b(?:ndonemoambuei|ndokambiai)\b/g, 'constante'], [/\bonemomyi\b/g, 'se mueve'], [/\by guy(?:pe)?\b/g, 'de profundidad en el agua'],
  [/\bmombyry(?:pa|piko|ta|tapa)(?: piko| pa)?\b/g, 'a que distancia'],
  // Antes, después, el último, el primero: si no se traducen, se pierden sin avisar.
  [/\bmboyve\b/g, 'antes'], [/\b(?:uperire|rire)\b/g, 'despues'], [/\bi?paha(?:ite)?(?:va|pe|gua)?\b/g, 'ultimo'], [/\bpeteiha\b/g, 'primer'], [/\bmokoiha\b/g, 'segundo cuerpo'],
  [/\b(?:ojevy(?:jey)?|oujey|ohojey)\b/g, 'vuelve'], [/\byvytu\b/g, 'viento'], [/\bysyry\b/g, 'rio'], [/\b(?:ndoguahei|nog?uahei|ndohupytyi)\b/g, 'no llega'], [/\bndaikatui\b/g, 'no puede'],
  [/\bpetei lado(?: gotyo)?\b/g, 'en el mismo sentido'], [/\bpetei tenda (?:guive|-?gui)\b/g, 'desde el mismo lugar'], [/\bpetei tiempo ?-?pe\b/g, 'al mismo tiempo'], [/\bmokoi (auto|moto|colectivo|ciclista|persona|piedra|pelota|bola|bloque|caja|bicicleta|chico|chica)s?(?:kuera)?\b/g, 'dos $1s'], [/(?<![\d.,])(\d[\d.,]*) ?-?gui (\d[\d.,]* ?[a-z/]+) (?:peve|meve)\b/g, 'de $1 a $2'],
  [/\b(?:amombo|alanza|atira|omombo|ojemombo)\b((?: \w+){0,3}?) yvate\b(?! ?-?(?:gui|guive|gotyo))/g, 'lanza$1 hacia arriba'], [/\b(?:amombo|alanza|atira)\b/g, 'lanza'],
  [/\baguejy(?:vo)?\b/g, 'baja'], [/\baguahe(?:vo)?\b/g, 'llega'], [/\b(?:aha|aguata|aviaja)\b/g, 'va'], [/\bajupi\b/g, 'sube'], [/\b(?:amyana|aempuja)\b/g, 'empuja'], [/\bahupi\b/g, 'levanta'], [/\b(?:aguapy|oguapy)\b/g, 'se sienta'],
  [/\bopesa\b/g, 'pesa'], [/\bonemongu'?e(?:vo)?\b/g, 'se mueve'], [/\bndoguata(?:i|iri)?\b/g, 'esta quieto'], [/\bojoavy\b/g, 'se separan'], [/\bambue\b/g, 'otro'], [/\by ryru\b/g, 'tanque de agua'], [/\bi?pypuku(?:kue)?\b/g, 'profundidad'], [/\biguy(?:pe)?\b(?! gotyo)/g, 'en el fondo'],
  [/\bho'?ata\b/g, 'caera'], [/\bho'?ava\b/g, 'que cae'], [/\bojapo\b/g, 'hace'], [/\bipeso\b/g, 'peso'],
  [/\bmba'?eicha(?:pa|piko|iko|ta|tapa)?\b/g, 'como'], [/\bmba'?ere(?:pa|piko|iko)?\b/g, 'por que'],
  [/\bmba'?e(?:ichagua)?(?:pa|piko|iko|ta|tapa)?(?: piko| iko| pa)?\b/g, 'que'],
  [/\bmb(?:ovy|oy)(?:pa|piko|iko|ta|tapa)?(?: piko| iko| pa)?\b/g, 'cuanto'],
  [/\bmoo(?:pa|piko|iko|guipa|mevepa|pevepa|meve|peve)?(?: piko| iko| pa)?\b/g, 'donde'],
  [/\baraka'?e(?:pa|piko|ta|tapa)?\b/g, 'cuando'], [/\bmava(?:pa|piko|iko)?\b/g, 'cual'],
  [/\bndaipori(?:ro)?\b/g, 'sin'], [/\b(rozamiento|friccion|roce|aire|peso|velocidad inicial|resistencia)(?: |-|')?yre\b/g, 'sin $1'], [/\b([a-z]+)(?: |-)?'yre\b/g, 'sin $1'],
  [/\b(?:yvate|yvateve) gotyo\b/g, 'hacia arriba'], [/\b(?:yvy|iguy|iguype|yvype) gotyo\b/g, 'hacia abajo'],
  [/\bose(?:vo|ta|vahe)?\b/g, 'sale'], [/\b(?:oparti|oarranca|onepyru|ofepyru)\b/g, 'arranca'],
  [/\b(?:oguahe(?:vo|ta)?|ohupyty(?:ta|vo)?)\b/g, 'llega'], [/\b(?:oho|ohovo|ohokuevo|oguata|oguatavo|onani|onanivo|oviaja)\b/g, 'va'],
  [/\b(?:omopya'?e|ombopya'?e|oacelera|oaselera|ojepya'?e)\b/g, 'acelera'], [/\b(?:ojoko|ojejoko|ofrena|ofrenavo)\b/g, 'frena'],
  [/\bopyta(?:vo)?\b/g, 'se detiene'], [/\b(?:ho'?a|ho'?avo)\b/g, 'cae'], [/\b(?:ojepoi|opoi|ojepoivo)\b/g, 'se suelta'],
  [/\bojupi(?:vo)?\b/g, 'sube'], [/\boguejy(?:vo)?\b/g, 'baja'],
  [/\b(?:omombo|ojemombo|oity|ojeity|olanza|ojelanza|otira|ojetira|opatea)\b/g, 'lanza'],
  [/\bque (puente|edificio|torre|mesa|arbol|casa|oga|techo|pozo|barranco|cerro) (?:i?yvatekue|ijyvate|yvate)\b/g, 'que altura tiene el $1'], [/\b(\d[\d.,]* ?(?:m|metros?|cm)) (?:i?yvatekue|ijyvate|yvate)\b/g, '$1 de altura'], [/\b(?:i?yvatekue|ijyvate|yvate)\b/g, 'altura'], [/\bmombyry(?:kue)?\b/g, 'lejos'], [/\bi?pohyi(?:kue)?\b/g, 'pesa'],
  [/\bi?mbarete(?:kue)?\b/g, 'fuerza'], [/\bi?pya'?e(?:kue)?\b/g, 'rapido'], [/\baravo\b/g, 'tiempo'], [/\bcuantos?(?: metros?)?(?: ?pa)? ohasa(?:ta)?\b/g, 'cuantos metros recorre'], [/\bohasa\b/g, 'pasa'],
  [/\bojere(?:vo)?\b/g, 'gira'], [/\boguereko(?:vo)?\b/g, 'tiene'], [/\b(?:omyana|omuana|oempuja|omongu'?e)\b/g, 'empuja'],
  [/\b(?:ohupi|omopu'?a|ojehupi|olevanta)\b/g, 'levanta'], [/\b(?:upei|upe rire)\b/g, 'despues'], [/\btera\b/g, 'o'],
  [/\b(?:ecalcula|ejapo|ejuhu|jajuhu|jacalcula|ajuhuse)\b/g, 'calcula'], [/\b(?:aikuaase|jaikuaase)\b/g, 'quiero saber'],
  [/\bjasy(?:-?pe)?\b/g, 'en la luna'], [/\byvy(?:-?pe)?\b/g, 'suelo'], [/\bha'?e\b/g, 'es'], [/\bha\b/g, 'y'], [/\bpetei(?:va|cha)?\b/g, 'un'],
  [/\breposo(?:-| )gui\b/g, 'desde el reposo'],
  [/\bcuanto (km|metros?|kilometros?|segundos?|newtons?|joules?|watts?|vatios?|kilos?|kg|minutos?|horas?)\b(?: pa\b)?/g, (m, u) => `cuantos ${/^k[mg]$|s$/.test(u) ? u : `${u}s`}`],
  [/\bcuanto (m\/s|km\/h)(?:-?pe)?\b/g, 'a cuantos $1'], [/\bun vuelta\b/g, 'una vuelta'],
  [/\bcuanto (altura|velocidad|fuerza|energia|distancia|tiempo|aceleracion|presion|potencia|trabajo|masa|peso)\b/g, 'que $1'],
];

/** Lo que quedó de los números sueltos, después de la tabla: «mokõi mitã» son dos chicos. */
export const NUMEROS_SUELTOS = [[/\bmokoi\b/g, 'dos'], [/\bmbohapy\b/g, 'tres'], [/\birundy\b/g, 'cuatro']];

/* ---------- Palabras en guaraní que nadie tradujo ---------- */

// Cómo se reconoce una palabra en guaraní: el pusó, la «y» entre consonantes,
// «mb-», «nd-», la «k», y los verbos con «o-», «re-», «ja-» adelante.
const PARECE = /'|^(?:mb|nd|ng)|[bcdfghjlmnpqrstvxz]y|^y[bcdfghjklmnpqrstvxz]|k|^(?:o|re|ja|ro|pe|e|a|na|i)h[aeiou]|^o[a-z]{3,}|^(?:re|a|ja|ro|e)(?:j|gu)|^i(?:p[aeiou]|[jk])|^(?:hagu|hap[ae]|heta|haime)|(?:kuera|haicha)$/;
// Las letras que solo tiene el guaraní lo dicen solas.
const SEGURA = /[ẽĩũỹãõ]|g̃|^(?:[oiea]|re|ja|pe|ro)?ñ(?!o\b|os\b|ad|oñ|and[uú])/iu;
const CASTELLANO = /^(?:ahora|ahi$|ahorr|ahog|agu[adj]|aguant|aguil|ajus|ajen|ajedr|ajo$|eje|reja|rejil|regul|regu?eton|k[mgwjnv]?$|kpa|kwh|kilo|kios|kart|kelvin|kine|v?[xyv]?y$|o(?:tr|nce$|cho|bj|bs|bt|bl|bra|cup|cur|este|fic|fre|hm|id|ig|jo|la|ll|lv|meg|nda|pci|per|pon|pue|pt|rbit|rden|rient|rig|rilla|ro$|sc|xi|ye|cean))/;
// Las que no cambian el problema: personas, animales, cosas, cortesías y nexos.
const INOFENSIVA = /^(?:jahecha|hagu[ae]?|haguaicha|hagueicha|cheve|ndeve|jave|i?poraitereii?|i?pora|ajapo\w*|rejapo\w*|ojapo\w*|ojejapo\w*|oreko\w*|orekova|reguereko|upevare|upeva|upeicha|va'era|va'ekue|peicha|peteichagua|he'i\w*|he'ise|kuri|katu|ikatu|piko|niko|ko|ko'a\w*|koa|kova|ko'ape|karai|kuimba'?e|kuna\w*|mita\w*|jagua|mbarakaja|vaka|kavaju|kururu|guyra|yvyra|yvyrare|kyse|voko|kachaka|kiosco|ituva|ityvyra|ryvy|itykera|rekove|reheve|rehegua|rehe|rehasa|gotyo|ypype|haimete|nde|kp|tembi'?u|onemoi|omoi|onembo'?y|oi|oikoteve|reikoteve|tekoteve|oneikoteve|oipota\w*|reipota\w*|aipota|rentende\w*|nantendei|ndantendei|ndaikuaai|aikuaa\w*|reikuaa\w*|jaikuaa\w*|naikumbyi|eipytyvo|cheipytyvo|emyesaka|emombe'?u|ehenduna|ehai|ere|ome'?e\w*|reme'?e|rejuhu\w*|ojuhu\w*|oipapa|okaru|oke|mba'?e|mba'?eve|nahaniri|ndaha'?ei|anete|hi'a|ipope|ka'aru|ko'e|pyhare\w*|asaje|hina|ojehu|ohecha\w*|osevahaguera|opa|ova|opi|oga)$/;

/** Las palabras del enunciado que parecen guaraní y no se entendieron, como las escribió el estudiante. */
export function sinEntender(leido, original) {
  const dichas = String(original ?? '').normalize('NFC').match(/[\p{L}\p{M}'’ʼ`´]+/gu) ?? [];
  const seguras = new Set(dichas.filter(d => SEGURA.test(d)).map(d => limpiar(d).replace(/[^a-z']/g, '')));
  const raras = [...new Set((leido.match(/[a-z']{2,}/g) ?? []).filter(w => (seguras.has(w) || (PARECE.test(w) && !CASTELLANO.test(w))) && !INOFENSIVA.test(w)))];
  if (!raras.length) return raras;
  return raras.map(w => dichas.find(d => limpiar(d).replace(/[^a-z']/g, '') === w) ?? w);
}
