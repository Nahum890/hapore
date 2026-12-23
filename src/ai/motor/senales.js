// Señales: palabras que cambian el problema («otra pelota», «en el último
// segundo», «ida y vuelta», «ni así lo mueve»). Cada escenario declara las que
// sabe tener en cuenta (`MANEJA`); si aparece una que no declaró, el motor no
// da ningún número: es mejor decir «esto no lo sé resolver con seguridad» que
// contestar otro problema parecido.
const EXCEPTO = [
  [/\bT\d+ (?:despues|mas tarde)\b/g, ' '], [/\bdespues de (?:[a-z]+[aei]r(?:se|l[oa])? |T\d+|L\d+|recorrer L\d+|haber \w+(?: \w+){0,3}|que (?:pas\w+|transcurr\w+) T\d+)/g, ' '], [/\bhasta (?:que |)(?:se )?(?:para\w*|deten\w*|detien\w*|fren\w*|lleg\w*|toc\w*|ca[ei]\w*|quedar?)\b/g, ' '],
  // «Va a 20 m/s. Entonces acelera…»: es el único movimiento del problema, no otra parte.
  [/^((?:(?!\b[TLA]\d)[^.?])*(?:V\d+|\b(?:detenid|parad|quiet)\w+|\breposo\b)(?:(?!\b[VTLA]\d)[^.?])*[.,;] ?(?:y )?)(?:entonces|luego|despues|recien)\b/, '$1'],
  [/\b(?:luego|despues) de (?:recorrer|avanzar|andar) [LT]\d+/g, ' '], [/\b(?:luego|despues|finalmente|entonces)\W*$/, ' '], [/\b(?:luego|despues) (?=(?:decime|dime|calcul\w*|hall\w*|determin\w*|indic\w*)\b)/g, ' '], [/\bcuanto tiempo despues\b/g, ' '],
  // «Una persona parada» no es una parada en el camino; la cima de un plano no es una loma.
  [/(?<=\b(?:esta|estaba|persona|mujer|senora|chica|nina|alumna) )paradas?\b/g, ' '], [/\bcima (?=de(?:l| un| una| la) (?:plano|rampa|tobogan|cuesta|pendiente|edificio|torre|arbol)\b)/g, ' '],
  // «La velocidad del sonido es V0. ¿Cuánto tarda en recorrer L1?»: es un MRU común.
  [/^(?!.*\b(?:eco|trueno|relampago|rayo|escuch\w+|oye|oyen|oir|oyo|ruido|grit\w+|golpe)\b)(.*)\b(?:velocidad del sonido|sonido(?= (?:viaja|va|se propaga|recorre|avanza|se mueve|tarda|recorrera)\b))\b/, '$1velocidad'],
  // «¿Cuánto le cambió la rapidez cada segundo?» pide la aceleración, no una comparación.
  [/\bcuanto (?:\w+ ){0,2}(?:cambi|aument|disminu|vari|crec|reduc|gan|pierd|perd)\w* (?:(?:de|la|su) )*(?:velocidad|rapidez) (?:(?:en|por|a|x) )?(?:cada )?segundo\b/g, ' '],
  // «Un rayo de luz» no es el de la tormenta.
  [/\brayos?\b(?=.*(?:\bluz\b|\bespejo\b|refrac|reflej|\bincid|\blaser\b))|(?<=(?:\bluz\b|\bespejo\b|refrac|reflej|\bincid|\blaser\b).*)\brayos?\b/g, ' '],
  [/\b(?:por |al |del |de )?otro lado\b|\botra vez\b|\bde otra (?:forma|manera)\b/g, ' '], [/\b(?:altura|alcance) maxim[oa]\b|\bmaxim[oa] (?:altura|alcance)\b/g, ' '],
];

const SENALES = [
  ['otro', 'hay más de un cuerpo', 'oĩ hetave peteĩ cuerpo-gui', /\b(?:otr[oa]s?|(?:lo|la|le) (?:pasa|adelanta|cruza) un[oa]?|ambos|ambas|el segundo|la segunda|los dos|las dos|entre si|mutuamente)\b/],
  ['cada', 'habla de «cada uno»', 'he’i «káda uno»', /\bcada (?:un[oa]|persona|amig[oa]|rueda|cuerda|cable|apoyo|extremo|vez|viaje|caja|bolsa)\b/],
  ['comparar', 'me pedís comparar dos valores', 'rejerure ambojoja mokõi valor', null, /\bcuant[oa]s? (?:\w+ ){0,3}(?:mas|menos|antes(?! de\b))\b|\bdiferencia\b|\bcuanto (?:\w+ ){0,2}(?:falta|sobra|separa|aumenta|aumento|disminuye|disminuyo|cambia|cambio|varia|vario|crece|crecio|reduce|redujo)\w*|\b(?:es|sera|seria) (?:mayor|menor|mas|menos|igual)\b|\b(?:cual|quien) (?:\w+ ){0,3}(?:mas|menos|primero|mayor|menor|gana)\b/],
  ['parte', 'pide solo una parte del movimiento', 'ojerure peteĩ pehẽngue año', /\b(?:ultim[oa]s?|primer[oa]?s?|segundo|tercer|cuarto|quinto|sexto|septimo|octavo|noveno|decimo) (?:T\d+|L\d+|segundos?|metros?|tramo|parte|mitad|hora|minuto)\b|\bsiguientes?\b|\brestantes?\b|\bmitad (?:del|de la|de su|de ese)\b|\ba mitad de\b|\bpunto medio\b/],
  ['fases', 'el movimiento cambia en el camino', 'movimiento iñambue tapére', /\b(?:luego|despues|a continuacion|finalmente|entonces|recien)\b|(?:,|;|\by) (?:sigue|continua|siguio|continuo)\b/],
  ['desfase', 'uno sale antes que el otro', 'peteĩva osẽ ambue mboyve', /\bT\d+ (?:antes|despues|mas tarde)\b|\bventaja\b|\bpor delante\b(?! de)|\badelantad\w+/],
  ['reaccion', 'hay un tiempo de reacción', 'oĩ tiempo de reacción', /\btiempo de reaccion\b|\breaccion(?:a|ar|o)\b/],
  ['pausa', 'hay una parada en el medio', 'oĩ peteĩ pyta mbytépe', /\b(?:descans\w+|paradas?(?! (?:sobre|en|encima|arriba)\b)|pausa|espera|semaforo)\b|\bse detiene (?:durante )?T\d|\bpara (?:durante )?T\d/],
  ['vuelta', 'hay ida y vuelta', 'oĩ oho ha oujey', /\bida y (?:la )?vuelta\b|\b(?:regres|retorn)\w+|\bde vuelta\b|\bvuelve\b|\bvolvio\b|\bvolver\b/],
  ['corriente', 'hay una corriente que lo lleva', 'oĩ corriente oguerahava', /\b(?:rio|arroyo|escalera mecanica|cinta transportadora|aguas? (?:arriba|abajo)|a favor de la corriente|contra la corriente)\b/],
  ['aire', 'el aire influye', 'aire omoambue', /\b(?:viento|paracaidas|paracaidista)\b|\bresistencia del aire\b|\b(?:roce|rozamiento|friccion) (?:del|con el) aire\b/],
  ['rozamiento', 'hay rozamiento', 'oĩ rozamiento', /\brozamiento\b|\bfriccion\b|\broce\b/],
  ['curva', 'el camino es una loma, un rizo o una curva', 'tape ha’e loma, rizo térã curva', /\b(?:loma|lomada|rizo|peralt\w*|looping|cima|baden|curva)\b/],
  ['nave', 'sale de algo que ya se movía', 'osẽ peteĩ mba’e omýiva gui', /\b(?:globo|helicoptero|avion|avioneta|dron|ascensor|elevador|montacargas)\b/],
  ['choque', 'hay un choque, un rebote o algo que se rompe', 'oĩ choque, rebote térã oñepẽva', /\b(?:rebot|choc|explot|explos|colision|incrust|estall|impact)\w*|\bchoque\b|\bse (?:corta|rompe|parte)\b/],
  ['sonido', 'entra la velocidad del sonido', 'oike velocidad del sonido', /\b(?:sonido|eco|trueno|relampago|rayo|escuch\w+|oye|oyen|oir|oyo|ruido|grit\w+)\b/],
  ['negado', 'dice que algo no llega a pasar', 'he’i peteĩ mba’e ndoikói', /\bsin (?:lograr|poder|conseguir|que se mueva|mover\w*)\b|\bno (?:logra|puede|consigue|se mueve|se movio|llega|alcanza|lo mueve|la mueve|se desplaza)\b|\bni (?:siquiera|un|asi)\b/],
  ['extremo', 'pide el valor mínimo o máximo', 'ojerure valor michĩvéva térã tuichavéva', null, /\bminim[oa]s?\b|\bmaxim[oa]s?\b|\bcomo mucho\b|\bal menos\b|\bpor lo menos\b/],
  ['bajo-horizontal', 'el ángulo es hacia abajo', 'ángulo oguejy gotyo', /\b(?:debajo|abajo) de la horizontal\b|\bbajo la horizontal\b|\bangulo hacia abajo\b|\bhacia abajo (?:con un angulo|formando|a G\d)/],
  ['aparente', 'habla del peso aparente o de una balanza', 'oñe’ẽ peso aparente térã balanza rehe', /\baparente\b|\bbalanza\b|\bbascula\b|\bingravid\w+/],
  ['no-uniforme', 'el cuerpo no es parejo o sobresale', 'cuerpo ndojojái térã osẽ', /\bno (?:es )?(?:uniforme|homogene\w+)|\bsobresal\w+|\bvoladizo\b/],
  ['hipotesis', 'pregunta qué pasaría si algo cambia', 'oporandu mba’épa oikóta oñemoambuérõ', /\b(?:duplic|triplic|cuadruplic)\w*|\bsi (?:la|el|su|se|ahora|en cambio) (?:\w+ ){0,4}(?:fuera|fuese|aumenta\w*|reduce|redujera|disminuye|cambia|hubiera|tuviera)\b/],
  ['variable', 'la fuerza va cambiando', 'fuerza oñemoambuévo oho', /\bfuerza variable\b|\baument\w+ (?:poco a poco|de a poco|gradualmente|de F\d+ a)\b|\bcada vez (?:mas|menos)\b/],
  ['costo', 'pregunta por plata', 'oporandu viru rehe', /\b(?:cuesta(?! (?:abajo|arriba))|costo|precio|guaranies|gs|tarifa|factura)\b/],
  ['inicio', 'ya venía moviéndose o ya había recorrido algo', 'omýima térã ohóma raẽ', /\bya (?:habia|llevaba|recorrio|avanzo|estaba|tenia|iba|venia|lleva)\b/],
  ['direccion', 'importa hacia dónde tira la fuerza', 'iñimportánte moõ gotyo fuerza', /\ben la (?:misma )?direccion (?:del|de la)\b|\ba lo largo (?:del|de la)\b|\bapuntando a\b/],
  ['raro', 'un valor de seno o coseno no coincide con el ángulo', 'seno térã coseno valor nome’ẽi ángulo ndive', null],
];

/** Señales presentes en lo leído: [{ id, es, gn }]. */
export function senales(l) {
  const sin = s => EXCEPTO.reduce((t, [re, por]) => t.replace(re, por), s);
  const s = sin(l.s), pregunta = sin(l.pide.map(p => p.frase).join(' . '));
  return SENALES.filter(([id, , , enTodo, enPregunta]) => (id === 'desfase' ? enTodo.test(l.s) : enTodo?.test(s)) || enPregunta?.test(pregunta) || (id === 'raro' && l.raro)).map(([id, es, gn]) => ({ id, es, gn }));
}

/** Qué señales sabe tener en cuenta cada escenario. */
export const MANEJA = {
  trenYPuente: ['curva'],
  encuentro: ['otro', 'cada', 'desfase', 'nave'],
  tramos: ['fases', 'parte'],
  mru: ['nave', 'curva'],
  mruv: ['nave', 'curva', 'desfase', 'pausa'],
  vertical: ['desfase', 'vuelta', 'choque'],
  parabolico: ['nave', 'vuelta', 'desfase', 'choque'],
  circular: ['curva', 'cada'],
  poleas: ['otro', 'rozamiento'],
  unidos: ['otro', 'rozamiento'],
  inclinado: ['rozamiento'],
  estatico: ['rozamiento', 'extremo', 'negado', 'comparar'],
  ascensor: ['nave', 'aparente', 'pausa'],
  segundaLey: ['otro', 'rozamiento'],
  palanca: ['otro', 'cada'],
  apoyos: ['otro', 'cada', 'pausa'],
  paralelas: ['otro'],
  prensa: ['otro', 'pausa', 'nave'],
  energias: ['curva', 'rozamiento'],
  trabajoYPotencia: ['rozamiento', 'nave', 'direccion'],
  resistencias: ['otro', 'cada'],
  leySimple: ['desfase'],
};
