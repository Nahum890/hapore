// Los temas tal como los muestra el recorrido de 13 contenidos: con «para qué
// sirve», cada letra de la fórmula explicada y práctica con pistas.
//
// Van aparte del catálogo (index.js) a propósito: el tutor responde con el
// catálogo, y sus respuestas no cambian hasta que el equipo lo decida. Para
// las pantallas del recorrido se importa desde acá, con los mismos nombres.
// Jopara: borrador, como el resto de la app.
import { PILOTO } from './piloto.js';
import { topicById as catalogTopic, topicCurriculum as catalogCurriculum } from './index.js';

export { normalize, pickLang } from './index.js';

const AJUSTADOS = [
  {
    id: 'mru', area: 'mecanica', icon: 'road',
    name: { es: 'Movimiento rectilíneo uniforme (MRU)', gn: 'MRU (velocidad constante)' },
    tagline: { es: 'Velocidad constante, en línea recta', gn: 'Velocidad constante, línea recta-pe' },
    why: { es: 'Te sirve para saber en cuánto tiempo llega el colectivo a tu parada.', gn: 'Nepytyvõ reikuaa hag̃ua mboy tiempo-pe og̃uahẽta colectivo nde parada-pe.' },
    summary: {
      es: ['La velocidad no cambia: recorre distancias iguales en tiempos iguales.', 'Para saber cuánto camino hace, se multiplica la velocidad por el tiempo.', 'Para saber cuánto tarda, se divide la distancia por la velocidad.'],
      gn: ['Velocidad ndokambiái: oguata distancia peteĩchagua tiempo peteĩchagua-pe.', 'Reikuaa hag̃ua mboy distancia oguata, oñemultiplica velocidad tiempo rehe.', 'Reikuaa hag̃ua mboy tiempo oipuru, oñedividi distancia velocidad rehe.'],
    },
    more: {
      es: ['Para saber cuándo llega: t = d / v, con camino recto, distancia conocida y velocidad constante. Con v = 0 nunca llega.', 'Gráfico x–t: una recta inclinada. Gráfico v–t: una recta horizontal.', 'Función horaria: x = x₀ + v · t.'],
      gn: ['Reikuaa hag̃ua araka’épa og̃uahẽ: t = d / v, tape línea recta, distancia reikuaáva ha velocidad constante reheve. v = 0 ramo araka’eve nog̃uahẽi.', 'Gráfico x–t: recta ijyvatéva. Gráfico v–t: recta horizontal.', 'Función horaria: x = x₀ + v · t.'],
    },
    formulas: [
      { f: 'd = v · t', es: 'Distancia recorrida: velocidad por tiempo.', gn: 'Distancia oguatava’ekue: velocidad por tiempo.' },
      { f: 'v = d / t', es: 'Velocidad constante.', gn: 'Velocidad constante.' },
      { f: 't = d / v', es: 'Tiempo en llegar (la velocidad no puede ser cero).', gn: 'Tiempo og̃uahẽ hag̃ua (velocidad ndaha’éiva’erã cero).' },
      { f: 't = D / (v_{1} + v_{2})', es: 'Si dos van uno hacia el otro: cuándo se encuentran.', gn: 'Mokõi oho ramo peteĩ ambue gotyo: araka’épa ojotopa.' },
      { f: 'x = x0 + v · t', es: 'Posición en el tiempo t.', gn: 'Posición tiempo t-pe.' },
    ],
    symbols: [
      { sym: 'd', es: 'distancia recorrida', gn: 'distancia oguatava’ekue', unit: 'm' },
      { sym: 'v', es: 'velocidad', gn: 'velocidad', unit: 'm/s' },
      { sym: 't', es: 'tiempo', gn: 'tiempo', unit: 's' },
      { sym: 'D', es: 'distancia que separa a los dos al salir', gn: 'mokõive mbytépe distancia osẽvo', unit: 'm' },
      { sym: 'v_{1}', es: 'velocidad de uno', gn: 'peteĩ velocidad', unit: 'm/s' },
      { sym: 'v_{2}', es: 'velocidad del otro', gn: 'ambue velocidad', unit: 'm/s' },
      { sym: 'x', es: 'posición en el tiempo t', gn: 'posición tiempo t-pe', unit: 'm' },
      { sym: 'x0', es: 'posición al empezar', gn: 'posición ñepyrũme', unit: 'm' },
    ],
    example: { es: 'Un colectivo va a 10 m/s por una calle recta. En 15 s recorre d = v · t = 10 · 15 = 150 m.', gn: 'Peteĩ colectivo oho 10 m/s-pe tape rectáre. 15 s-pe oguata d = v · t = 10 · 15 = 150 m.' },
    mistake: { es: 'Usar minutos u horas mezclados con m/s.', gn: 'Jaipuru minuto térã hora m/s ndive.' },
    sim: { type: 'motion', mode: 'mru' },
    practice: ['ruta-mru-distance', 'ruta-mru-time', 'ruta-mru-meet'],
    quiz: [
      { q: { es: 'En el MRU, mientras el colectivo avanza, su velocidad…', gn: 'MRU-pe, colectivo oguata aja, ivelocidad…' }, options: [{ es: 'Va aumentando', gn: 'Ojupi ohóvo' }, { es: 'No cambia', gn: 'Ndokambiái' }, { es: 'Es cero', gn: 'Cero' }], a: 1, why: { es: 'En el MRU recorre distancias iguales en tiempos iguales: la velocidad es siempre la misma. Lo que aumenta es la distancia recorrida. Con velocidad cero no avanzaría.', gn: 'MRU-pe oguata distancia peteĩchagua tiempo peteĩchagua-pe: velocidad peteĩchante akóinte. Ojupíva ha’e distancia oguatava’ekue. Velocidad cero reheve ndoguatái.' } },
      { q: { es: 'A 20 m/s durante 10 s recorre…', gn: '20 m/s-pe 10 s aja oguata…' }, options: [{ es: '2 m', gn: '2 m' }, { es: '200 m', gn: '200 m' }, { es: '30 m', gn: '30 m' }], a: 1, why: { es: 'Cada segundo avanza 20 m; en 10 s, 200 m. 2 m sale de dividir 20 / 10, y eso no es una distancia.', gn: 'Káda segundo oguata 20 m; 10 s-pe, 200 m. 2 m osẽ ñadividíramo 20 / 10, ha upéva ndaha’éi distancia.' } },
      { q: { es: 'Un colectivo va a 10 m/s durante 2 minutos. ¿Cuánto recorre?', gn: 'Peteĩ colectivo oho 10 m/s-pe 2 minuto aja. ¿Mboýpa oguata?' }, options: [{ es: '20 m', gn: '20 m' }, { es: '5 m', gn: '5 m' }, { es: '1200 m', gn: '1200 m' }], a: 2, why: { es: '2 minutos son 120 s: d = v · t = 10 · 120 = 1200 m. El 20 sale de usar los minutos como si fueran segundos.', gn: '2 minuto ha’e 120 s: d = v · t = 10 · 120 = 1200 m. 20 osẽ jaipurúramo minuto segundo-icha.' } },
    ],
    keywords: ['mru', 'velocidad constante', 'rectilineo uniforme', 'funcion horaria', 'encuentro', 'alcanza'],
  },
  {
    id: 'mruv', area: 'mecanica', icon: 'speed',
    name: { es: 'Movimiento uniformemente variado (MRUV)', gn: 'MRUV (aceleración constante)' },
    tagline: { es: 'Aceleración constante: acelera o frena parejo', gn: 'Aceleración constante: oacelera térã ofrena parejo' },
    why: { es: 'Te sirve para saber cuánta distancia necesita una moto para frenar antes de un cruce.', gn: 'Nepytyvõ reikuaa hag̃ua mboy distancia oikotevẽ peteĩ moto opyta hag̃ua cruce mboyve.' },
    summary: {
      es: ['La aceleración dice cuánto cambia la velocidad cada segundo. Acá cambia siempre lo mismo.', 'Si acelerás, vas cada vez más rápido. Si frenás, vas cada vez más lento.', 'Al frenar, la velocidad baja hasta cero y ahí se queda: el freno no la hace ir para atrás.'],
      gn: ['Aceleración he’i mboy okambia velocidad káda segundo. Ko’ápe okambia akóinte peteĩcha.', 'Reacelera ramo, reho pya’eve ohóvo. Refrena ramo, reho mbeguéve ohóvo.', 'Ofrena jave, velocidad oguejy cero peve ha upépe opyta: ndoho jeýi tapykue gotyo.'],
    },
    more: {
      es: ['La velocidad cambia lo mismo cada segundo (aceleración constante).', 'Acelerado (MUA) si a y v van en el mismo sentido; retardado (MUR) si van en sentidos opuestos.', 'Gráfico v–t: recta inclinada; el área debajo es el desplazamiento.'],
      gn: ['Velocidad okambia peteĩcha káda segundo (aceleración constante).', 'Acelerado (MUA) a ha v oho peteĩ sentido-pe; retardado (MUR) ojoavýramo.', 'Gráfico v–t: recta ijyvatéva; área iguýpe ha’e desplazamiento.'],
    },
    formulas: [
      { f: 'v = v0 + a · t', es: 'Velocidad en el tiempo t.', gn: 'Velocidad tiempo t-pe.' },
      { f: 'd = ½ a · t²', es: 'Distancia si parte del reposo (sin velocidad al empezar).', gn: 'Distancia osẽramo reposo-gui (velocidad’ỹre ñepyrũme).' },
      { f: 'd = v0² / (2 · |a|)', es: 'Metros que necesita para detenerse al frenar. |a| es la aceleración sin el signo.', gn: 'Mboy metro oikotevẽ opyta hag̃ua ofrena jave. |a| ha’e aceleración signo’ỹre.' },
      { f: 'x = x0 + v0 · t + ½ a · t²', es: 'Posición (función horaria).', gn: 'Posición (función horaria).' },
      { f: 'v² = v0² + 2 a · d', es: 'Sin tiempo (Torricelli).', gn: 'Tiempo’ỹre (Torricelli).' },
    ],
    symbols: [
      { sym: 'v', es: 'velocidad en el tiempo t', gn: 'velocidad tiempo t-pe', unit: 'm/s' },
      { sym: 'v0', es: 'velocidad al empezar', gn: 'velocidad ñepyrũme', unit: 'm/s' },
      { sym: 'a', es: 'aceleración (si frena es negativa: va en sentido contrario)', gn: 'aceleración (ofrena ramo negativo: oho sentido rovái)', unit: 'm/s²' },
      { sym: 't', es: 'tiempo', gn: 'tiempo', unit: 's' },
      { sym: 'x', es: 'posición en el tiempo t', gn: 'posición tiempo t-pe', unit: 'm' },
      { sym: 'x0', es: 'posición al empezar', gn: 'posición ñepyrũme', unit: 'm' },
      { sym: 'd', es: 'distancia que avanza (desplazamiento)', gn: 'distancia oguatáva (desplazamiento)', unit: 'm' },
    ],
    example: { es: 'Una moto a 12 m/s frena a 3 m/s²: pierde 3 m/s cada segundo y para en 12 / 3 = 4 s. Recorre d = v0² / (2 · |a|) = 144 / 6 = 24 m.', gn: 'Peteĩ moto 12 m/s-pe ofrena 3 m/s² reheve: operde 3 m/s káda segundo ha opyta 12 / 3 = 4 s-pe. Oguata d = v0² / (2 · |a|) = 144 / 6 = 24 m.' },
    mistake: { es: 'Olvidar el signo negativo de la aceleración cuando frena.', gn: 'Ñanderesarái aceleración signo negativo-gui ofrenávo.' },
    sim: { type: 'motion', mode: 'mruv' },
    practice: ['ruta-mruv-final-speed', 'ruta-mruv-distance', 'ruta-mruv-brake'],
    quiz: [
      { q: { es: 'Parte del reposo con a = 2 m/s². A los 5 s su velocidad es…', gn: 'Osẽ reposo-gui a = 2 m/s² reheve. 5 s-pe ivelocidad…' }, options: [{ es: '10 m/s', gn: '10 m/s' }, { es: '2,5 m/s', gn: '2,5 m/s' }, { es: '25 m/s', gn: '25 m/s' }], a: 0, why: { es: 'Cada segundo gana 2 m/s: en 5 s, 10 m/s. El 25 sale de ½·2·5², que son metros y no m/s.', gn: 'Káda segundo ohupyty 2 m/s: 5 s-pe, 10 m/s. 25 osẽ ½·2·5²-gui, upéva metro, ndaha’éi m/s.' } },
      { q: { es: 'Una moto tiene una aceleración de 3 m/s². ¿Qué quiere decir?', gn: 'Peteĩ moto oguereko aceleración 3 m/s². ¿Mba’épa he’ise?' }, options: [{ es: 'Que avanza 3 m cada segundo', gn: 'Oguataha 3 m káda segundo' }, { es: 'Que tarda 3 s en frenar', gn: 'Oipuruha 3 s ofrena hag̃ua' }, { es: 'Que su velocidad cambia 3 m/s cada segundo', gn: 'Ivelocidad okambiaha 3 m/s káda segundo' }], a: 2, why: { es: 'La aceleración cuenta cuánto cambia la velocidad en cada segundo. «3 m cada segundo» sería una velocidad de 3 m/s, no una aceleración.', gn: 'Aceleración he’i mboy okambia velocidad káda segundo. «3 m káda segundo» ha’e velocidad 3 m/s, ndaha’éi aceleración.' } },
      { q: { es: 'Un auto frena: su aceleración es…', gn: 'Peteĩ auto ofrena: iaceleración…' }, options: [{ es: 'Del mismo sentido que v', gn: 'v sentido-pe' }, { es: 'De sentido contrario a v', gn: 'v sentido rovái' }, { es: 'Cero', gn: 'Cero' }], a: 1, why: { es: 'Para frenar, la aceleración se opone al movimiento. Que vaya cada vez más lento no quiere decir que sea cero: la velocidad está cambiando.', gn: 'Ofrena hag̃ua, aceleración ombotove movimiento. Mbeguevéma oho ramo jepe, aceleración ndaha’éi cero: velocidad okambia hína.' } },
    ],
    keywords: ['mruv', 'mua', 'mur', 'aceleracion constante', 'frena', 'frenado', 'parte del reposo', 'torricelli', 'uniformemente variado', 'acelera'],
  },
  {
    id: 'caida-libre', area: 'mecanica', icon: 'drop',
    name: { es: 'Movimiento vertical en el vacío', gn: 'Movimiento vertical vacío-pe' },
    tagline: { es: 'Caída libre y tiro vertical', gn: 'Caída libre ha tiro vertical' },
    why: { es: 'Te sirve para saber con qué velocidad llega al piso algo que se cae, como una herramienta en una obra.', gn: 'Nepytyvõ reikuaa hag̃ua mba’e velocidad-pe og̃uahẽ yvýpe peteĩ mba’e ho’áva, obra-pe peteĩ herramienta-icha.' },
    summary: {
      es: ['Sin aire, todo cae igual: lo pesado y lo liviano llegan juntos. Eso es caer en el vacío.', 'Con aire, algo liviano y ancho, como una hoja, tarda más.', 'Al caer, cada segundo va 9,8 m/s más rápido. Si lo tirás hacia arriba, pierde eso cada segundo.'],
      gn: ['Aire’ỹre, opa mba’e ho’a peteĩcha: ipohýiva ha ivevúiva og̃uahẽ oñondive. Upéva ha’e ho’a vacío-pe.', 'Aire reheve, peteĩ mba’e ivevúi ha ipe, hogue-icha, oipuru tiempo hetave.', 'Ho’a aja, káda segundo oho 9,8 m/s pya’eve. Remombóramo yvate gotyo, operde upéva káda segundo.'],
    },
    more: {
      es: ['Sin aire, todos los cuerpos caen con la misma aceleración: g ≈ 9,8 m/s².', 'Un mango y una hoja soltados juntos desde la misma altura llegan juntos si no hay aire. Con aire, la hoja tarda más.', 'Hacia arriba la velocidad disminuye 9,8 m/s cada segundo; en la altura máxima vale cero.', 'El tiempo de subida es igual al de bajada (al mismo nivel).'],
      gn: ['Aire’ỹre, opa mba’e ho’a peteĩ aceleración reheve: g ≈ 9,8 m/s².', 'Mango ha hogue ojeheja ramo oñondive peteĩchagua altura-gui, aire’ỹre og̃uahẽ oñondive. Aire reheve, hogue oipuru tiempo hetave.', 'Yvate gotyo velocidad oguejy 9,8 m/s káda segundo; altura máxima-pe ha’e cero.', 'Tiempo ojupívo ha’e peteĩcha oguejývo (peteĩ nivel-pe).'],
    },
    formulas: [
      { f: 'v = g · t', es: 'Velocidad de algo que se soltó (sin aire).', gn: 'Ojehejáva ho’a velocidad (aire’ỹre).' },
      { f: 't = √(2h / g)', es: 'Cuánto tarda en caer desde una altura h.', gn: 'Mboy tiempo-pe ho’a altura h-gui.' },
      { f: 'H_{máx} = v0² / (2g)', es: 'Altura máxima del tiro vertical.', gn: 'Tiro vertical altura máxima.' },
      { f: 'v = v0 − g · t', es: 'Velocidad (positivo hacia arriba).', gn: 'Velocidad (positivo yvate gotyo).' },
      { f: 'h = v0 · t − ½ g · t²', es: 'Altura respecto al punto de lanzamiento.', gn: 'Altura oñemombohágui.' },
    ],
    symbols: [
      { sym: 'v', es: 'velocidad en el tiempo t', gn: 'velocidad tiempo t-pe', unit: 'm/s' },
      { sym: 'v0', es: 'velocidad con la que se lanza (0 si solo se suelta)', gn: 'velocidad oñemombo jave (0 ojeheja año ramo)', unit: 'm/s' },
      { sym: 'g', es: 'gravedad: 9,8', gn: 'gravedad: 9,8', unit: 'm/s²' },
      { sym: 't', es: 'tiempo', gn: 'tiempo', unit: 's' },
      { sym: 'h', es: 'altura medida desde donde se lanza (al soltar: desde dónde cae)', gn: 'altura oñemombohágui oñemedi (ojeheja ramo: moõguipa ho’a)', unit: 'm' },
      { sym: 'H_{máx}', es: 'altura máxima del tiro', gn: 'tiro altura máxima', unit: 'm' },
    ],
    example: { es: 'Un mango cae desde 4,9 m, sin contar el aire: t = √(2h / g) = √(9,8 / 9,8) = 1 s. Llega a v = g · t = 9,8 · 1 = 9,8 m/s, unos 35 km/h.', gn: 'Mango ho’a 4,9 m-gui, aire’ỹre: t = √(2h / g) = √(9,8 / 9,8) = 1 s. Og̃uahẽ v = g · t = 9,8 · 1 = 9,8 m/s reheve, 35 km/h rupi.' },
    mistake: { es: 'Pensar que lo pesado cae más rápido (en el vacío caen igual).', gn: 'Ñaimo’ã ipohýiva ho’a pya’eve (vacío-pe ho’a peteĩcha).' },
    sim: { type: 'freefall', mode: 'drop' },
    practice: ['ruta-ff-time', 'ruta-ff-speed', 'ruta-ff-hmax'],
    quiz: [
      { q: { es: 'En el punto más alto de un tiro vertical, la velocidad es…', gn: 'Tiro vertical yvatevehápe, velocidad…' }, options: [{ es: 'Máxima', gn: 'Máxima' }, { es: 'Cero', gn: 'Cero' }, { es: 'Igual a g', gn: 'g ha’eháicha' }], a: 1, why: { es: 'Deja de subir y empieza a bajar: v = 0. «Igual a g» confunde: g es la aceleración, y sigue valiendo 9,8 m/s² incluso arriba.', gn: 'Ndojupivéima ha oñepyrũ oguejy: v = 0. «g ha’eháicha» ombojavy: g ha’e aceleración, yvatevehápe jepe ha’e 9,8 m/s².' } },
      { q: { es: 'En el vacío, una pluma y una piedra soltadas juntas…', gn: 'Vacío-pe, peteĩ pluma ha ita ojeheja oñondive…' }, options: [{ es: 'Cae primero la piedra', gn: 'Ita ho’a raẽ' }, { es: 'Llegan juntas', gn: 'Og̃uahẽ oñondive' }, { es: 'La pluma no cae', gn: 'Pluma ndoho’ái' }], a: 1, why: { es: 'Sin aire, la aceleración es g para todos. Que la piedra llegue primero es lo que pasa con aire, que frena mucho más a la pluma.', gn: 'Aire’ỹre, aceleración ha’e g opavavépe. Ita og̃uahẽ raẽ aire reheve, aire ojokovégui pluma.' } },
      { q: { es: 'Se lanza hacia arriba a 19,6 m/s. ¿Cuánto tarda en subir?', gn: 'Oñemombo yvate gotyo 19,6 m/s-pe. ¿Mboy tiempo ojupi?' }, options: [{ es: '1 s', gn: '1 s' }, { es: '2 s', gn: '2 s' }, { es: '4 s', gn: '4 s' }], a: 1, why: { es: 'Cada segundo pierde 9,8 m/s: en 2 s llega a cero. 4 s es el tiempo de subir y volver.', gn: 'Káda segundo operde 9,8 m/s: 2 s-pe og̃uahẽ cero-pe. 4 s ha’e ojupi ha oguejy jey tiempo.' } },
    ],
    keywords: ['caida libre', 'cae', 'se deja caer', 'tiro vertical', 'lanza hacia arriba', 'hacia abajo', 'vacio', 'gravedad'],
  },
  {
    id: 'movimiento-parabolico', area: 'mecanica', icon: 'launch',
    name: { es: 'Movimiento parabólico', gn: 'Movimiento parabólico' },
    tagline: { es: 'MRU horizontal + caída vertical', gn: 'MRU horizontal + caída vertical' },
    why: { es: 'Te sirve para entender cómo hacer un pase largo o un tiro libre que llegue justo.', gn: 'Nepytyvõ rentende hag̃ua mba’éichapa peteĩ pase puku térã tiro libre og̃uahẽ porã.' },
    summary: {
      es: ['La pelota hace dos cosas a la vez: avanza hacia adelante, y además sube y baja.', 'Si sale muy baja, cae enseguida; si sale muy empinada, sube mucho y avanza poco.', 'Sin aire y saliendo desde el piso, llega más lejos si la pateás a 45°.'],
      gn: ['Pelota ojapo mokõi mba’e oñondive: oho tenonde gotyo, ha ojupi ha oguejy.', 'Osẽ karapeterei ramo, ho’a pya’e; oñembo’yeterei ramo, ojupi heta ha oho sa’i tenonde gotyo.', 'Aire’ỹre ha osẽvo yvýgui, og̃uahẽ mombyryvéta repatea ramo 45° reheve.'],
    },
    more: {
      es: ['Horizontal: velocidad constante (MRU). Vertical: aceleración g (MRUV).', 'Componentes: vx = v₀·cos θ y v0y = v₀·sen θ.', '45° da el mayor alcance solo si sale y cae a la misma altura, sin aire, con g constante y la misma rapidez.', 'En esas condiciones, 30° y 60° llegan igual de lejos.'],
      gn: ['Horizontal: velocidad constante (MRU). Vertical: aceleración g (MRUV).', 'Componente: vx = v₀·cos θ ha v0y = v₀·sen θ.', '45° og̃uahẽ mombyryvéva osẽ ha ho’a ramo año peteĩchagua altura-pe, aire’ỹre, g constante ha rapidez peteĩcha reheve.', 'Upe condición-pe, 30° ha 60° og̃uahẽ peteĩcha.'],
    },
    formulas: [
      { f: 'T = 2 · v0 · sen θ / g', es: 'Tiempo de vuelo.', gn: 'Tiempo de vuelo.' },
      { f: 'H_{máx} = v0² · sen²θ / (2g)', es: 'Altura máxima.', gn: 'Altura máxima.' },
      { f: 'R = v0² · sen(2θ) / g', es: 'Alcance si sale y cae a la misma altura.', gn: 'Alcance osẽ ha ho’a peteĩchagua altura-pe.' },
    ],
    symbols: [
      { sym: 'R', es: 'alcance: distancia horizontal hasta que vuelve a la misma altura', gn: 'alcance: distancia horizontal ou jey peve peteĩchagua altura-pe', unit: 'm' },
      { sym: 'v0', es: 'rapidez con la que sale', gn: 'rapidez osẽ jave', unit: 'm/s' },
      { sym: 'θ', es: 'ángulo de salida respecto del piso', gn: 'ángulo osẽvo yvy ndive', unit: '°' },
      { sym: 'g', es: 'gravedad: 9,8', gn: 'gravedad: 9,8', unit: 'm/s²' },
      { sym: 'H_{máx}', es: 'altura máxima', gn: 'altura máxima', unit: 'm' },
      { sym: 'T', es: 'tiempo que está en el aire', gn: 'tiempo oĩva yvytúre', unit: 's' },
    ],
    example: { es: 'Un saque largo a 20 m/s y 45°, sin aire: R = v0² · sen(2θ) / g = 20² · sen 90° / 9,8 ≈ 40,8 m.', gn: 'Saque puku 20 m/s-pe 45° reheve, aire’ỹre: R = v0² · sen(2θ) / g = 20² · sen 90° / 9,8 ≈ 40,8 m.' },
    mistake: { es: 'Confundir seno y coseno al descomponer la velocidad.', gn: 'Ñambojavy seno ha coseno velocidad ñamboja’óvo.' },
    sim: { type: 'projectile', mode: 'free' },
    practice: ['ruta-proj-range', 'ruta-proj-hmax', 'ruta-proj-time'],
    legacyPractice: true,
    quiz: [
      { q: { es: 'Durante el vuelo, la velocidad horizontal…', gn: 'Vuelo aja, velocidad horizontal…' }, options: [{ es: 'Aumenta', gn: 'Ojupi' }, { es: 'No cambia', gn: 'Ndokambiái' }, { es: 'Disminuye hasta cero', gn: 'Oguejy cero peve' }], a: 1, why: { es: 'Sin aire no hay fuerza horizontal, así que la velocidad horizontal no cambia. La que cambia es la vertical, y por eso el camino es una curva.', gn: 'Aire’ỹre ndaipóri fuerza horizontal, upéicha velocidad horizontal ndokambiái. Okambiáva ha’e vertical, ha upévare tape ha’e curva.' } },
      { q: { es: 'Sin aire, saliendo y cayendo a la misma altura con la misma rapidez, ¿qué ángulo llega más lejos?', gn: 'Aire’ỹre, osẽ ha ho’a peteĩchagua altura-pe rapidez peteĩcha reheve, ¿mba’e ángulo og̃uahẽ mombyryvéva?' }, options: [{ es: '30°', gn: '30°' }, { es: '45°', gn: '45°' }, { es: '60°', gn: '60°' }], a: 1, why: { es: 'sen(2·45°) = 1, el máximo. Con 60° sube más pero cae antes: llega igual que con 30°. Si saliera desde más alto, el mejor ángulo sería un poco menor que 45°.', gn: 'sen(2·45°) = 1, máximo. 60° reheve ojupi hetave ha katu ho’a hi’aguĩve: og̃uahẽ 30° ha’eháicha. Osẽ ramo yvatevégui, ángulo iporãvéva michĩve 45°-gui.' } },
      { q: { es: 'En la altura máxima, la velocidad vertical es…', gn: 'Altura máxima-pe, velocidad vertical…' }, options: [{ es: 'Cero', gn: 'Cero' }, { es: 'Igual a la horizontal', gn: 'Horizontal ha’eháicha' }, { es: 'Máxima', gn: 'Máxima' }], a: 0, why: { es: 'Deja de subir; solo queda la velocidad horizontal. La velocidad total no es cero: la pelota sigue avanzando.', gn: 'Ndojupivéima; opyta velocidad horizontal añoite. Velocidad total ndaha’éi cero: pelota oho gueteri tenonde gotyo.' } },
    ],
    keywords: ['parabolico', 'parabola', 'tiro oblicuo', 'alcance', 'proyectil', 'angulo de lanzamiento'],
  },
  {
    id: 'movimiento-circular', area: 'mecanica', icon: 'orbit',
    name: { es: 'Movimiento circular', gn: 'Movimiento circular' },
    tagline: { es: 'Girar: período, frecuencia y aceleración centrípeta', gn: 'Ojere: período, frecuencia ha aceleración centrípeta' },
    why: { es: 'Te sirve para entender por qué conviene bajar la velocidad antes de una curva cerrada.', gn: 'Nepytyvõ rentende hag̃ua mba’érepa iporã reho mbeguekatu peteĩ curva cerrada-pe.' },
    summary: {
      es: ['Al girar, aunque vayas igual de rápido, vas cambiando de dirección todo el tiempo.', 'Para girar hace falta algo que te empuje hacia el centro, como la baranda de la calesita.', 'Si te soltás, salís derecho para donde ibas. Eso es salir por la tangente.'],
      gn: ['Rejere aja, reho jepe peteĩcha pya’e, nde dirección okambia akóinte.', 'Rejere hag̃ua oikotevẽ peteĩ mba’e nemyañáva centro gotyo, calesita baranda-icha.', 'Rejepo’i ramo, resẽ tenonde gotyo, reho haguéicha. Upéva ha’e resẽ tangente rupi.'],
    },
    more: {
      es: ['En el MCU la rapidez es constante pero la dirección cambia: hay aceleración hacia el centro.', 'Período T: tiempo de una vuelta. Frecuencia f = 1/T (vueltas por segundo).', 'Velocidad angular ω = 2π/T; velocidad tangencial v = ω·r.', 'Mirado desde el suelo, el asiento o la baranda te empujan hacia el centro. Si te soltaras, saldrías por la tangente.', 'La «fuerza centrífuga» solo aparece cuando mirás desde la calesita que gira.'],
      gn: ['MCU-pe rapidez constante, dirección katu okambia: oĩ aceleración centro gotyo.', 'Período T: peteĩ vuelta tiempo. Frecuencia f = 1/T (vuelta káda segundo).', 'Velocidad angular ω = 2π/T; velocidad tangencial v = ω·r.', 'Yvy guive ojehecháramo, asiento térã baranda nemyaña centro gotyo. Rejepo’i ramo, resẽta tangente rupi.', 'Pe «fuerza centrífuga» ojekuaa calesita ojeréva guive reñeha’ãrõ jave año.'],
    },
    formulas: [
      { f: 'T = t / n', es: 'Período: el tiempo total dividido por las vueltas.', gn: 'Período: tiempo total oñedividíva vuelta rehe.' },
      { f: 'f = 1 / T', es: 'Frecuencia: vueltas en cada segundo (en hertz, Hz).', gn: 'Frecuencia: mboy vuelta káda segundo (hertz-pe, Hz).' },
      { f: 'v = 2π · r / T', es: 'Velocidad tangencial: la vuelta entera dividida por su tiempo.', gn: 'Velocidad tangencial: peteĩ vuelta pukukue oñedividíva itiempo rehe.' },
      { f: 'a_{c} = v² / r', es: 'Aceleración centrípeta.', gn: 'Aceleración centrípeta.' },
      { f: 'F_{c} = m · v² / r', es: 'Fuerza neta hacia el centro.', gn: 'Fuerza neta centro gotyo.' },
      { f: 'ω = 2π / T', es: 'Velocidad angular (rad/s).', gn: 'Velocidad angular (rad/s).' },
      { f: 'v = ω · r', es: 'Velocidad tangencial.', gn: 'Velocidad tangencial.' },
    ],
    symbols: [
      { sym: 'T', es: 'período: tiempo de una vuelta', gn: 'período: peteĩ vuelta tiempo', unit: 's' },
      { sym: 't', es: 'tiempo de todas las vueltas juntas', gn: 'opa vuelta tiempo oñondive', unit: 's' },
      { sym: 'n', es: 'cuántas vueltas dio', gn: 'mboy vuelta ome’ẽ', unit: '' },
      { sym: 'f', es: 'frecuencia: vueltas por segundo', gn: 'frecuencia: vuelta káda segundo', unit: 'Hz' },
      { sym: 'π', es: 'el número pi, 3,14', gn: 'número pi, 3,14', unit: '' },
      { sym: 'r', es: 'radio del círculo', gn: 'círculo radio', unit: 'm' },
      { sym: 'v', es: 'velocidad tangencial', gn: 'velocidad tangencial', unit: 'm/s' },
      { sym: 'a_{c}', es: 'aceleración centrípeta (hacia el centro)', gn: 'aceleración centrípeta (centro gotyo)', unit: 'm/s²' },
      { sym: 'F_{c}', es: 'fuerza neta hacia el centro', gn: 'fuerza neta centro gotyo', unit: 'N' },
      { sym: 'm', es: 'masa', gn: 'masa', unit: 'kg' },
      { sym: 'ω', es: 'velocidad angular', gn: 'velocidad angular', unit: 'rad/s' },
    ],
    example: { es: 'En la calesita, a 2 m del centro y con una vuelta cada 4 s: v = 2π · r / T = 2 · 3,14 · 2 / 4 = 3,14 m/s. Hacia el centro, a = v² / r = 3,14² / 2 ≈ 4,9 m/s².', gn: 'Calesita-pe, 2 m centro-gui ha peteĩ vuelta káda 4 s: v = 2π · r / T = 2 · 3,14 · 2 / 4 = 3,14 m/s. Centro gotyo, a = v² / r = 3,14² / 2 ≈ 4,9 m/s².' },
    mistake: { es: 'Creer que sin cambio de rapidez no hay aceleración.', gn: 'Ñaimo’ã rapidez ndokambiáiramo ndaipóriha aceleración.' },
    sim: { type: 'circular', mode: 'calesita' },
    practice: ['ruta-circ-period', 'ruta-circ-speed', 'ruta-circ-accel', 'ruta-circ-force'],
    quiz: [
      { q: { es: 'Mirado desde el suelo, en un giro con rapidez constante la aceleración apunta…', gn: 'Yvy guive ojehecháramo, rapidez constante reheve ojere jave, aceleración oho…' }, options: [{ es: 'Hacia el centro', gn: 'Centro gotyo' }, { es: 'Hacia afuera', gn: 'Okápe gotyo' }, { es: 'No hay aceleración', gn: 'Ndaipóri aceleración' }], a: 0, why: { es: 'La velocidad va cambiando de dirección hacia adentro. «Hacia afuera» es lo que sentís al girar, no lo que se ve desde el suelo.', gn: 'Velocidad okambia dirección hyepy gotyo. «Okápe gotyo» ha’e reñandúva rejere aja, ndaha’éi yvy guive ojehecháva.' } },
      { q: { es: 'Si da 4 vueltas en 2 s, su frecuencia es…', gn: '4 vuelta 2 s-pe, ifrecuencia…' }, options: [{ es: '0,5 Hz', gn: '0,5 Hz' }, { es: '2 Hz', gn: '2 Hz' }, { es: '8 Hz', gn: '8 Hz' }], a: 1, why: { es: 'f = 4/2 = 2 vueltas por segundo. 0,5 es el período en segundos, no la frecuencia.', gn: 'f = 4/2 = 2 vuelta káda segundo. 0,5 ha’e período segundo-pe, ndaha’éi frecuencia.' } },
      { q: { es: 'Si se suelta la piedra de una honda, sale…', gn: 'Ojeheja ramo ita honda-gui, osẽ…' }, options: [{ es: 'Hacia el centro', gn: 'Centro gotyo' }, { es: 'Derecho, por la tangente', gn: 'Tenonde gotyo, tangente rupi' }, { es: 'Hacia atrás', gn: 'Tapykue gotyo' }], a: 1, why: { es: 'Sigue con la velocidad que tenía en ese instante. Al centro la llevaba la honda: sin honda, nada la tira hacia adentro.', gn: 'Osegi ivelocidad upe instante-pegua reheve. Honda ogueraha va’ekue centro gotyo: honda’ỹre, mba’eve nogueraháiva hyepy gotyo.' } },
    ],
    keywords: ['circular', 'mcu', 'periodo', 'frecuencia', 'velocidad angular', 'centripeta', 'vueltas', 'rpm', 'calesita'],
  },
  {
    id: 'newton', area: 'mecanica', icon: 'push',
    name: { es: 'Leyes de Newton', gn: 'Newton ley-kuéra' },
    tagline: { es: 'Plano inclinado, masas acopladas y F = m·a', gn: 'Plano inclinado, masa acoplada ha F = m·a' },
    why: { es: 'Te sirve para saber cuánta fuerza hace falta para subir una carretilla cargada por una rampa en una obra.', gn: 'Nepytyvõ reikuaa hag̃ua mboy fuerza oikotevẽ ñahupi hag̃ua peteĩ carretilla henyhẽva rampa rupi obra-pe.' },
    summary: {
      es: ['Inercia (1.ª ley): si nada lo empuja ni lo frena, algo sigue como estaba. Por eso te vas para adelante cuando el colectivo frena.', 'Para cambiar la velocidad de algo hace falta fuerza, y más cuanto más pesado es (2.ª ley).', 'Acción y reacción (3.ª ley): si empujás la pared, la pared te empuja igual.'],
      gn: ['Inercia (1.ª ley): mba’eve nomyañái ha nombopytái ramo, peteĩ mba’e opyta oĩ haguéicha. Upévare colectivo ofrena jave reho tenonde gotyo.', 'Ñamoambue hag̃ua velocidad oikotevẽ fuerza, ha hetave ipohýive ramo (2.ª ley).', 'Acción ha reacción (3.ª ley): remyaña ramo pared, pared nemyaña avei peteĩcha.'],
    },
    more: {
      es: ['En una rampa, el peso se separa en dos: m·g·sen θ a lo largo y m·g·cos θ contra la rampa.', 'Para subir a velocidad constante hacés F = m·g·(sen θ + μ·cos θ), paralela a la rampa.', 'Dos masas unidas por una cuerda se mueven con la misma aceleración.', '1.ª ley (inercia): sin fuerza neta, un cuerpo sigue quieto o en MRU. Por eso en el colectivo te vas hacia adelante cuando frena.', '2.ª ley: la fuerza neta es m·a. 3.ª ley: toda acción tiene una reacción igual y opuesta, en otro cuerpo.', 'Hay fuerzas a distancia (peso, eléctrica, magnética) y de contacto (normal, rozamiento, elástica).'],
      gn: ['Rampa-pe, peso oñemboja’o mokõime: m·g·sen θ rampa pukukue ha m·g·cos θ rampa gotyo.', 'Ojupi hag̃ua velocidad constante-pe, ejapo F = m·g·(sen θ + μ·cos θ), rampa ndive paralelo.', 'Mokõi masa oñapytĩva peteĩ sã-pe omýi peteĩ aceleración reheve.', '1.ª ley (inercia): fuerza neta’ỹre, cuerpo opyta kirirĩ térã MRU-pe. Upévare colectivo ofrena jave reho tenonde gotyo.', '2.ª ley: fuerza neta ha’e m·a. 3.ª ley: opa acción oguereko reacción peteĩchagua ha rovái, cuerpo ambuépe.', 'Oĩ fuerza mombyry guive (peso, eléctrica, magnética) ha contacto rupive (normal, rozamiento, elástica).'],
    },
    formulas: [
      { f: 'P = m · g', es: 'Peso.', gn: 'Peso.' },
      { f: 'F = m · a', es: 'Fuerza neta que hace falta para acelerar.', gn: 'Fuerza neta oikotevẽva oacelera hag̃ua.' },
      { f: 'a = F / m', es: 'La misma ley, para sacar la aceleración.', gn: 'Upe ley, osẽ hag̃ua aceleración.' },
      { f: 'f_{r} = μ · N', es: 'Rozamiento.', gn: 'Rozamiento.' },
      { f: 'F = m · g · (sen θ + μ · cos θ)', es: 'Fuerza para subir la rampa a velocidad constante.', gn: 'Fuerza ojupi hag̃ua rampa velocidad constante-pe.' },
      { f: 'a = g · (sen θ − μ · cos θ)', es: 'Bloque que baja solo por la rampa.', gn: 'Bloque oguejýva ijehegui rampa rupi.' },
      { f: 'a = m_{2} · g / (m_{1} + m_{2})', es: 'Mesa sin roce con una masa colgando: aceleración de las dos.', gn: 'Mesa roce’ỹva ha peteĩ masa osãingóva: mokõivéva aceleración.' },
      { f: 'a = (m_{1} − m_{2}) · g / (m_{1} + m_{2})', es: 'Dos masas colgando de una polea (m₁ es la más pesada).', gn: 'Mokõi masa osãingóva peteĩ polea-gui (m₁ ha’e ipohýivéva).' },
      { f: 'F_{neta} = m · a', es: 'Segunda ley (fuerza neta).', gn: 'Mokõiha ley (fuerza neta).' },
    ],
    symbols: [
      { sym: 'F', es: 'fuerza (en la rampa, la que hacés paralela a ella)', gn: 'fuerza (rampa-pe, rejapóva paralelo)', unit: 'N' },
      { sym: 'm', es: 'masa', gn: 'masa', unit: 'kg' },
      { sym: 'g', es: 'gravedad: 9,8', gn: 'gravedad: 9,8', unit: 'm/s²' },
      { sym: 'θ', es: 'inclinación de la rampa', gn: 'rampa inclinación', unit: '°' },
      { sym: 'μ', es: 'coeficiente de rozamiento (cuánto se traba el contacto)', gn: 'rozamiento coeficiente (mboýpa ojoko contacto)', unit: '' },
      { sym: 'a', es: 'aceleración', gn: 'aceleración', unit: 'm/s²' },
      { sym: 'm_{1}', es: 'masa apoyada en la mesa (si cuelgan las dos, la más pesada)', gn: 'masa mesa ári (mokõivéva osãingo ramo, ipohýivéva)', unit: 'kg' },
      { sym: 'm_{2}', es: 'masa que cuelga (si cuelgan las dos, la otra)', gn: 'masa osãingóva (mokõivéva osãingo ramo, ambuéva)', unit: 'kg' },
      { sym: 'F_{neta}', es: 'suma de todas las fuerzas', gn: 'opa fuerza suma', unit: 'N' },
      { sym: 'f_{r}', es: 'fuerza de rozamiento', gn: 'rozamiento fuerza', unit: 'N' },
      { sym: 'N', es: 'fuerza normal: el apoyo de la superficie', gn: 'fuerza normal: superficie apoyo', unit: 'N' },
      { sym: 'P', es: 'peso', gn: 'peso', unit: 'N' },
    ],
    example: { es: 'Carretilla de 40 kg en una rampa de 10° sin roce: F = m · g · sen θ = 40 · 9,8 · 0,174 ≈ 68 N. Levantarla pide todo el peso: P = m · g = 40 · 9,8 = 392 N.', gn: 'Carretilla 40 kg rampa 10°-pe roce’ỹre: F = m · g · sen θ = 40 · 9,8 · 0,174 ≈ 68 N. Ñahupi voi ramo ojerure opa peso: P = m · g = 40 · 9,8 = 392 N.' },
    mistake: { es: 'Usar todo el peso a lo largo de la rampa: ahí solo actúa la parte m·g·sen θ.', gn: 'Jaipuru opa peso rampa pukukue-pe: upépe omba’apo m·g·sen θ añoite.' },
    sim: { type: 'incline', mode: 'rampa' },
    practice: ['newton-ramp-up', 'newton-table', 'ruta-newton-incline', 'ruta-newton-atwood', 'ruta-newton-accel', 'ruta-newton-force', 'ruta-newton-weight'],
    quiz: [
      { q: { es: 'Empujás una carretilla rampa arriba a velocidad constante. La fuerza neta sobre ella es…', gn: 'Remyaña carretilla rampa ári gotyo velocidad constante-pe. Fuerza neta hi’ári…' }, options: [{ es: 'Cero', gn: 'Cero' }, { es: 'Hacia arriba de la rampa', gn: 'Rampa yvate gotyo' }, { es: 'Igual al peso', gn: 'Peso ha’eháicha' }], a: 0, why: { es: 'Velocidad constante quiere decir aceleración cero, así que la fuerza neta es cero. Tu empuje va hacia arriba, pero lo compensan la parte del peso y el roce.', gn: 'Velocidad constante he’ise aceleración cero, upéicha fuerza neta cero. Nde fuerza oho yvate gotyo, ha katu ocompensa peso parte ha rozamiento.' } },
      { q: { es: 'Dos bloques van unidos por una cuerda tensa: uno en la mesa y otro colgando. ¿Cómo son sus aceleraciones?', gn: 'Mokõi bloque oñapytĩ peteĩ sã atãme: peteĩ mesa ári ha ambue osãingo. ¿Mba’éichapa iaceleración?' }, options: [{ es: 'El que cuelga acelera más', gn: 'Osãingóva oacelera hetave' }, { es: 'Iguales', gn: 'Peteĩcha' }, { es: 'El de la mesa no acelera', gn: 'Mesa-pegua ndoaceleri' }], a: 1, why: { es: 'La cuerda no se estira: lo que avanza uno avanza el otro, en el mismo tiempo. El que cuelga tira, pero los dos aceleran igual.', gn: 'Sã ndojepysói: peteĩ oguataháicha oguata ambue, peteĩchagua tiempo-pe. Osãingóva ombotyryry, ha katu mokõivéva oacelera peteĩcha.' } },
      { q: { es: 'El colectivo frena de golpe y los pasajeros se van hacia adelante. Es…', gn: 'Colectivo ofrena sapy’a ha pasajero-kuéra oho tenonde gotyo. Ha’e…' }, options: [{ es: 'Inercia (1.ª ley)', gn: 'Inercia (1.ª ley)' }, { es: 'Acción y reacción', gn: 'Acción ha reacción' }, { es: 'Una fuerza que los empuja hacia adelante', gn: 'Fuerza omyañáva chupekuéra tenonde gotyo' }], a: 0, why: { es: 'El cuerpo tiende a seguir como venía. No hace falta ninguna fuerza hacia adelante: el que frena es el colectivo.', gn: 'Tete oho gueteri oho haguéicha. Noikotevẽi fuerza tenonde gotyo: ofrenáva ha’e colectivo.' } },
    ],
    keywords: ['newton', 'fuerza', 'inercia', 'accion y reaccion', 'masa', 'peso', 'rozamiento', 'friccion', 'plano inclinado', 'polea', 'masas acopladas', 'normal'],
  },
  {
    id: 'energia', area: 'mecanica', icon: 'bolt',
    name: { es: 'Energía mecánica', gn: 'Energía mecánica' },
    tagline: { es: 'Energía cinética, potencial y su conservación', gn: 'Energía cinética, potencial ha iñeñongatu' },
    why: { es: 'Te sirve para saber cuánta velocidad vas a juntar bajando una loma en bici y frenar a tiempo.', gn: 'Nepytyvõ reikuaa hag̃ua mboy velocidad rehupytýta reguejy jave loma bici-pe ha refrena hag̃ua hi’órape.' },
    summary: {
      es: ['Por estar alto se tiene energía potencial; por moverse, energía cinética.', 'Las dos juntas son la energía mecánica. Al bajar una loma, la potencial pasa a cinética.', 'Con rozamiento, una parte se vuelve calor (energía térmica): no desaparece.'],
      gn: ['Reime jave yvate reguereko energía potencial; remýi jave, energía cinética.', 'Mokõivéva oñondive ha’e energía mecánica. Reguejy jave loma, potencial oiko cinética-ramo.', 'Rozamiento reheve, peteĩ parte oiko calor-ramo (energía térmica): ndokañýi.'],
    },
    more: {
      es: ['Energía potencial: la que se tiene por estar alto. Vale m·g·h.', 'Energía cinética: la del movimiento. Vale ½·m·v².', 'Las dos juntas son la energía mecánica. Sin rozamiento se conserva.', 'Con rozamiento, una parte pasa a energía térmica: no desaparece, cambia de forma.', 'Trabajo y potencia tienen su propio tema.'],
      gn: ['Energía potencial: reguerekóva reime haguére yvate. Ha’e m·g·h.', 'Energía cinética: movimiento-pegua. Ha’e ½·m·v².', 'Mokõivéva oñondive ha’e energía mecánica. Rozamiento’ỹre oñeñongatu.', 'Rozamiento reheve, peteĩ parte ohasa energía térmica-pe: ndokañýi, okambia iforma.', 'Trabajo ha potencia oguereko itema teéva.'],
    },
    formulas: [
      { f: 'E_{p} = m · g · h', es: 'Energía potencial gravitatoria.', gn: 'Energía potencial gravitatoria.' },
      { f: 'E_{c} = ½ m · v²', es: 'Energía cinética.', gn: 'Energía cinética.' },
      { f: 'E_{m} = E_{c} + E_{p}', es: 'Energía mecánica.', gn: 'Energía mecánica.' },
      { f: 'E_{m} = m · g · h + ½ m · v²', es: 'La mecánica, con la fórmula de cada una.', gn: 'Mecánica, peteĩteĩ fórmula reheve.' },
      { f: 'v = √(2 · g · h)', es: 'Velocidad abajo si sale del reposo y no hay rozamiento.', gn: 'Velocidad yvýpe, kirirĩgui osẽramo ha rozamiento’ỹre.' },
    ],
    symbols: [
      { sym: 'E_{c}', es: 'energía cinética', gn: 'energía cinética', unit: 'J' },
      { sym: 'm', es: 'masa', gn: 'masa', unit: 'kg' },
      { sym: 'v', es: 'velocidad', gn: 'velocidad', unit: 'm/s' },
      { sym: 'E_{p}', es: 'energía potencial', gn: 'energía potencial', unit: 'J' },
      { sym: 'g', es: 'gravedad: 9,8', gn: 'gravedad: 9,8', unit: 'm/s²' },
      { sym: 'h', es: 'altura sobre el punto de abajo', gn: 'altura yvyguýgui', unit: 'm' },
      { sym: 'E_{m}', es: 'energía mecánica', gn: 'energía mecánica', unit: 'J' },
    ],
    example: { es: 'Bajás sin pedalear una loma de 5 m, sin rozamiento: v = √(2 · g · h) = √(2 · 9,8 · 5) = √98 ≈ 9,9 m/s, casi 36 km/h.', gn: 'Reguejy loma 5 m repedalea’ỹre, rozamiento’ỹre: v = √(2 · g · h) = √(2 · 9,8 · 5) = √98 ≈ 9,9 m/s, 36 km/h aguĩ.' },
    mistake: { es: 'Olvidar elevar al cuadrado la velocidad en la energía cinética.', gn: 'Ñanderesarái velocidad cuadrado-gui energía cinética-pe.' },
    sim: { type: 'energy', mode: 'loma' },
    practice: ['ruta-en-potential', 'ruta-en-speed-from-height', 'en-mechanical', 'ruta-en-kinetic'],
    quiz: [
      { q: { es: 'Si la velocidad se duplica, la energía cinética…', gn: 'Velocidad mokõi veces, energía cinética…' }, options: [{ es: 'Se duplica', gn: 'Mokõi veces' }, { es: 'Se cuadruplica', gn: 'Irundy veces' }, { es: 'No cambia', gn: 'Ndokambiái' }], a: 1, why: { es: 'Depende de v²: 2² = 4. «Se duplica» pasa con la masa, no con la velocidad.', gn: 'Odepende v²-gui: 2² = 4. «Mokõi veces» oiko masa ndive, ndaha’éi velocidad ndive.' } },
      { q: { es: 'Sin rozamiento, al bajar una loma…', gn: 'Rozamiento’ỹre, reguejy jave loma…' }, options: [{ es: 'La energía mecánica disminuye', gn: 'Energía mecánica oguejy' }, { es: 'La potencial se transforma en cinética', gn: 'Potencial oiko cinética-ramo' }, { es: 'Se gana energía potencial', gn: 'Ojehupyty energía potencial' }], a: 1, why: { es: 'Bajás y vas más rápido: lo que deja de ser potencial pasa a cinética. La suma queda igual.', gn: 'Reguejy ha reho pya’eve: potencial oiko cinética-ramo. Suma opyta peteĩcha.' } },
      { q: { es: 'Con rozamiento, ¿a dónde va la energía mecánica que falta?', gn: 'Rozamiento reheve, ¿moõpa oho pe energía mecánica ofaltáva?' }, options: [{ es: 'Desaparece', gn: 'Okañy' }, { es: 'Pasa a energía térmica', gn: 'Ohasa energía térmica-pe' }, { es: 'Se guarda en la bici', gn: 'Oñeñongatu bici-pe' }], a: 1, why: { es: 'Las ruedas, los frenos y el aire se calientan un poco. La energía no desaparece: cambia de forma.', gn: 'Rueda, freno ha aire haku michĩmi. Energía ndokañýi: okambia iforma.' } },
    ],
    keywords: ['energia', 'cinetica', 'potencial', 'trabajo', 'potencia', 'rendimiento', 'conservacion de la energia', 'joule', 'watt', 'mecanica'],
  },
];

export const ROUTE_TOPICS = [...AJUSTADOS, ...PILOTO];
const BY_ID = new Map(ROUTE_TOPICS.map(topic => [topic.id, topic]));

export const topicById = id => BY_ID.get(id) ?? catalogTopic(id);

/** Un tema que no figura en el programa toma el lugar de su tema padre. */
export const topicCurriculum = id => catalogCurriculum(BY_ID.get(id)?.parent ?? id);
