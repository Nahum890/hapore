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
  [/\b(?:por |al |del |de )?otro lado\b|\botra vez\b|\bde otra (?:forma|manera)\b/g, ' '],
  // «¿Qué aceleración mínima necesita?» es la misma cuenta: usar toda la pista.
  [/\baceleracion (?:minima|maxima)(?= (?:necesita|debe|hace falta|tiene que|deberia|precisa))|\bpotencia minima\b/g, ' '],
  // «Sin contar la barra»: no pesa; no es una parte del viaje.
  [/\bsin (?:contar|incluir) (?:el peso de )?(?:la|el|las|los) (?:barra|tabla|palanca|regla|viga|cano|varilla|cuerda|soga|polea|aire|roce|rozamiento|friccion|peso|masa)s?\b/g, ' '],
  [/\b(?:altura|alcance) maxim[oa]\b|\bmaxim[oa] (?:altura|alcance)\b/g, ' '],
];

const SENALES = [
  ['otro', 'hay más de un cuerpo', 'oĩ hetave peteĩ cuerpo-gui', /\b(?:otr[oa]s?|(?:lo|la|le) (?:pasa|adelanta|cruza) un[oa]?|ambos|ambas|el segundo|la segunda|los dos|las dos|entre si|mutuamente)\b/],
  ['cada', 'habla de «cada uno»', 'he’i «káda uno»', /\bcada (?:un[oa]|persona|amig[oa]|rueda|cuerda|cable|apoyo|extremo|vez|viaje|caja|bolsa)\b/],
  ['comparar', 'me pedís comparar dos valores', 'rejerure ambojoja mokõi valor', null, /\bcuant[oa]s? (?:\w+ ){0,3}(?:mas|menos|antes(?! de\b))\b|\bdiferencia\b|\bcuanto (?:\w+ ){0,2}(?:falta|sobra|separa|aumenta|aumento|disminuye|disminuyo|cambia|cambio|varia|vario|crece|crecio|reduce|redujo)\w*|\b(?:es|sera|seria) (?:mayor|menor|mas|menos|igual)\b|\b(?:cual|quien) (?:\w+ ){0,3}(?:mas|menos|primero|mayor|menor|gana)\b/],
  ['parte', 'pide solo una parte del movimiento', 'ojerure peteĩ pehẽngue año', /\b(?:ultim[oa]s?|primer[oa]?s?|segundo|tercer|cuarto|quinto|sexto|septimo|octavo|noveno|decimo) (?:T\d+|L\d+|segundos?|metros?|tramo|parte|mitad|hora|minuto)\b|\bultim[oa]s? (?:de |[a-z]+ de )?(?:es[oa]s?|l[oa]s|sus?|est[oa]s)\b|\bsiguientes?\b|\brestantes?\b|\bmitad (?:del|de la|de su|de ese)\b|\ba mitad de\b|\bpunto medio\b/],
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
  // Matices de la pregunta: «un segundo antes de llegar» no es «al llegar». Quien contesta los tiene que haber tenido en cuenta.
  ['antes-de', 'pregunta por un momento anterior', 'oporandu ambue tiempo mboyvegua rehe', null, /\b(?:T\d+|L\d+|(?:un|medio) (?:segundo|minuto|instante|metro)|una (?:hora|fraccion)|(?:poco|mucho)) antes (?:de|que)\b|\b(?<!justo |inmediatamente )antes de (?:que )?(?:empezar a |comenzar a |empiece a |comience a )?(?:fren|aceler|sal(?:ir|ga)|sub|arranc|partir|parta|dobl|gir)\w*|\bjusto antes de (?:fren|aceler|arranc|sal|sub)\w*|\bcuando (?:le |les |solo |todavia |aun )*(?:falt|qued)\w+|\bfaltando\b|\ba falta de\b/],
  ['un-momento', 'pregunta por una parte del recorrido', 'oporandu peteĩ pehẽngue rehe', null, /\bmientras (?:fren|aceler|sub|baj|vuelv|regres|gir|dobl|ca[ei]|descans|va |esta )\w*|\b(?:al|cuando) (?:volv|vuelv|regres|rebot)\w*\b(?! (?:a|al|a las?|a su|a sus|a mis?) ?(?:nivel|altura|mism|punto|suelo|piso|mano|lanzamiento|tierra)\w*)|\b(?:despues de|tras) (?:rebot|choc|golpe|toc|fren|volv|regres|solt)\w*|\b(?:si|cuando|al) (?:\w+ ){0,3}?(?:cort(?:a|an|ar|e|en|ara|aran|amos|aba)|romp\w+|desprend\w+|revient\w+)\b|\b(?:solo|solamente|unicamente) (?:de|a la|en la|la) (?:ida|vuelta|subida|bajada)\b|\b(?:(?<!tiempo )de|en la|a la) (?:ida|subida|bajada|vuelta)\b(?! y)|\bdurante (?:la|el) (?:frenad|subid|bajad|acelerac|ida|vuelta|descans|parada)\w*/],
  ['cual-parte', 'pregunta por una parte del recorrido', 'oporandu peteĩ pehẽngue rehe', null, /\b(?:primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|ultim[oa]|penultim[oa])s? (?:vuelta|salto|rebote|viaje|etapa|tramo|parte|mitad|fase|seccion|piso|escalon)s?\b|\bcada (?:tramo|parte|etapa|mitad|fase|salto|rebote)\b|\b(?:en|de) (?:ese|este) (?:ultimo |primer |segundo )?(?:tramo|trecho)\b/],
  ['al-pasar', 'mide lo que tarda en pasar por delante de algo', 'omedi mboy tiempopa ohasa peteĩ mba’e renondépe', /\b(?:pasa\w*|cruza\w*|recorre\w*|atraviesa\w*|ve pasar)(?: \w+){0,5} (?:ventana|ventanal|puerta|cartel|sensor|sensores|fotocelula|persiana)(?: (?:que|cuya|de|mide|en|alto|altura|largo))+ [LT]\d/, null],
  ['contando', 'dice qué hay que contar o no', 'he’i mba’épa ojepapa va’erã', null, /\b(?<!sin )(?:contando|incluyendo)\b/],
  ['sin-contar', 'dice qué no hay que contar', 'he’i mba’épa nojepapaiva’erã', null, /\b(?:sin (?:contar|incluir)|descontando|quitando|aparte de)\b/],
  ['visto-desde', 'pregunta cómo se ve desde otro lado', 'oporandu mba’éichapa ojehecha ambue hendágui', null, /\bvist[oa] (?:desde|por)\b|\bpara (?:un observador|alguien|quien|el que)\b|\brespecto (?:a|de|al|del) (?:otr|conductor|pasajer|chofer|tren|auto|bote|avion|primer|segund)\w*/],
  ['al-principio', 'pregunta solo por el principio', 'oporandu iñepyrũme año', null, null],
  ['raro', 'un valor de seno o coseno no coincide con el ángulo', 'seno térã coseno valor nome’ẽi ángulo ndive', null],
];

// «Un auto frena… ¿cuánto recorre mientras frena?»: no hay otra parte, es el mismo movimiento.
const MOMENTO = /\b(?:mientras|durante (?:el|la)) (fren|aceler|sub|baj|ca[ei])\w*/;
function unSoloMomento(l, pregunta) {
  const raiz = MOMENTO.exec(pregunta)?.[1], resto = raiz && l.pide.reduce((t, p) => t.replace(p.frase, ' '), l.s);
  return !!raiz && new RegExp(`\\b(?:des)?${raiz}`).test(resto) && !['fren', 'aceler', 'sub', 'baj'].some(x => x !== raiz && new RegExp(`\\b${x}`).test(resto)) && !/\b(?:luego|despues|entonces|constante)\b/.test(resto);
}

/** ¿La pregunta es por una parte (la segunda mitad, el tercer segundo) y no por todo? */
export const preguntaPorUnaParte = l => l.pide.some(p => /\b(?:primer|segund|tercer|cuart|ultim|penultim)[oa]?s?\b|\bmitad\b|\bpunto medio\b|\bpara (?:el|la) otr[oa]\b/.test(p.cola));

/** Señales presentes en lo leído: [{ id, es, gn }]. */
export function senales(l) {
  const sin = s => EXCEPTO.reduce((t, [re, por]) => t.replace(re, por), s);
  const s = sin(l.s), pregunta = sin(l.pide.map(p => p.frase).join(' . '));
  return SENALES.filter(([id, , , enTodo, enPregunta]) => !(id === 'un-momento' && unSoloMomento(l, pregunta)) && ((id === 'desfase' ? enTodo.test(l.s) : enTodo?.test(s)) || enPregunta?.test(pregunta) || (id === 'raro' && l.raro) || (id === 'al-principio' && l.pide.some(p => /^(?:distancia|tiempo|alcance|altura|velocidad|velocidad-final)$/.test(p.que) && /\bal (?:principio|comienzo|inicio)\b/.test(p.cola))))).map(([id, es, gn]) => ({ id, es, gn }));
}

/** Qué señales sabe tener en cuenta cada escenario. */
export const MANEJA = {
  trenYPuente: ['curva'],
  encuentro: ['otro', 'cada', 'desfase', 'nave'],
  tramos: ['fases', 'parte', 'contando'],
  mru: ['nave', 'curva', 'al-principio'],
  mruv: ['nave', 'curva', 'desfase', 'pausa'],
  vertical: ['desfase', 'vuelta', 'choque'],
  parabolico: ['nave', 'vuelta', 'desfase', 'choque'],
  circular: ['curva', 'cada'],
  poleas: ['otro', 'rozamiento'],
  unidos: ['otro', 'rozamiento'],
  inclinado: ['rozamiento'],
  estatico: ['rozamiento', 'extremo', 'negado', 'comparar'],
  ascensor: ['nave', 'aparente', 'pausa', 'un-momento'],
  planoLanzado: ['un-momento'],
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
