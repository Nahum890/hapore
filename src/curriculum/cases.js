// Un caso de la vida real por contenido del recorrido (route.js). Cada paso es
// corto; en los pasos con `ask` se predice antes de ver la explicación.
// `yes` y `no` enseñan: `no` sirve para cualquiera de las otras opciones.
// Jopara: borrador, como el resto de la app.

const L = (es, gn) => ({ es, gn });
const N = value => L(value, value); // opción que se escribe igual en los dos idiomas

export const CASES = {
  mru: {
    title: L('El colectivo y la parada', 'Colectivo ha parada'),
    steps: [
      { text: L('El colectivo está a 150 m de tu parada y va a 10 m/s por una calle recta, sin cambiar de velocidad.', 'Colectivo oĩ 150 m nde parada-gui ha oho 10 m/s-pe tape recta rupi, ivelocidad ndokambiáiva.') },
      {
        text: L('Antes de hacer la cuenta, arriesgá una respuesta.', 'Jacalcula mboyve, ere nde respuesta.'),
        ask: {
          q: L('¿Cuánto creés que tarda en llegar?', '¿Mboy tiempo-pe reimo’ã og̃uahẽtaha?'),
          options: [N('10 s'), N('1500 s'), N('15 s')],
          a: 2,
          yes: L('Sí: 150 m, a 10 m por segundo, son 15 segundos.', 'Heẽ: 150 m, 10 m káda segundo-pe, ha’e 15 segundo.'),
          no: L('Mirá así: cada segundo avanza 10 m. ¿Cuántos segundos hacen falta para 150 m?', 'Ehecha péicha: káda segundo oguata 10 m. ¿Mboy segundo oikotevẽ 150 m-pe g̃uarã?'),
        },
      },
      { text: L('Con velocidad constante, el tiempo es la distancia dividida por la velocidad: t = d / v = 150 / 10 = 15 s.', 'Velocidad constante reheve, tiempo ha’e distancia oñedividíva velocidad rehe: t = d / v = 150 / 10 = 15 s.') },
      {
        text: L('Ahora cambiá la velocidad.', 'Ko’ág̃a emoambue velocidad.'),
        ask: {
          q: L('Si el colectivo fuera a 15 m/s, ¿tardaría más o menos?', 'Colectivo oho ramo 15 m/s-pe, ¿oipurúta tiempo hetave térã sa’ive?'),
          options: [L('Menos', 'Sa’ive'), L('Más', 'Hetave'), L('Lo mismo', 'Peteĩcha')],
          a: 0,
          yes: L('Sí: 150 / 15 = 10 s. Más velocidad, menos tiempo para la misma distancia.', 'Heẽ: 150 / 15 = 10 s. Velocidad tuichave, tiempo sa’ive peteĩchagua distancia-pe.'),
          no: L('Pensalo así: en cada segundo avanza más. 150 / 15 = 10 s, así que llega antes.', 'Epensamína: káda segundo oguata hetave. 150 / 15 = 10 s, upéicha og̃uahẽ pya’eve.'),
        },
      },
      { text: L('En la calle de verdad hay semáforos y frenadas. El MRU sirve cuando la velocidad casi no cambia.', 'Tape añetépe oĩ semáforo ha frenada. MRU iporã velocidad haimete ndokambiáiramo.') },
    ],
    closing: L('Con velocidad constante: t = d / v. Si la velocidad es cero, no llega nunca.', 'Velocidad constante reheve: t = d / v. Velocidad cero ramo araka’eve nog̃uahẽi.'),
  },

  mruv: {
    title: L('La moto frena antes del cruce', 'Moto ofrena cruce mboyve'),
    steps: [
      { text: L('Una moto va a 12 m/s (unos 43 km/h) y ve el cruce. Frena parejo: pierde 3 m/s cada segundo.', 'Peteĩ moto oho 12 m/s-pe (43 km/h rupi) ha ohecha cruce. Ofrena parejo: operde 3 m/s káda segundo.') },
      {
        text: L('Contá cómo va cambiando la velocidad.', 'Ehecha mba’éichapa okambia velocidad.'),
        ask: {
          q: L('¿Cuánto tarda en quedar quieta?', '¿Mboy tiempo-pe opytáta?'),
          options: [N('12 s'), N('4 s'), N('3 s')],
          a: 1,
          yes: L('Sí: va a 12 m/s y pierde 3 por segundo. En 4 segundos queda en cero.', 'Heẽ: oho 12 m/s-pe ha operde 3 káda segundo. 4 segundo-pe og̃uahẽ cero-pe.'),
          no: L('Contá segundo a segundo: 12, 9, 6, 3, 0. Son 4 segundos.', 'Eipapa segundo por segundo: 12, 9, 6, 3, 0. Ha’e 4 segundo.'),
        },
      },
      { text: L('En esos 4 segundos la velocidad promedio es 6 m/s. Recorre 6 × 4 = 24 m antes de parar.', 'Umi 4 segundo aja velocidad promedio ha’e 6 m/s. Oguata 6 × 4 = 24 m opyta mboyve.') },
      {
        text: L('¿Y si va al doble de velocidad?', '¿Ha oho ramo mokõi veces pya’eve?'),
        ask: {
          q: L('A 24 m/s y con el mismo freno, ¿cuántos metros necesita?', '24 m/s-pe, peteĩ freno reheve, ¿mboy metro oikotevẽ?'),
          options: [N('96 m'), N('48 m'), N('24 m')],
          a: 0,
          yes: L('Sí: 96 m. Tarda el doble y además va más rápido: la distancia se multiplica por 4.', 'Heẽ: 96 m. Oipuru mokõi veces tiempo ha oho pya’eve avei: distancia oñemultiplica 4 rehe.'),
          no: L('Tarda 8 s en parar y su velocidad promedio es 12 m/s: 12 × 8 = 96 m. Es cuatro veces más, no el doble.', 'Opyta hag̃ua oipuru 8 s ha velocidad promedio ha’e 12 m/s: 12 × 8 = 96 m. Ha’e irundy veces, ndaha’éi mokõi.'),
        },
      },
      { text: L('Y eso sin contar el tiempo que se tarda en reaccionar: mientras tanto, la moto sigue avanzando.', 'Ha upéva jaipapa’ỹre tiempo reacción-pegua: upe aja moto oho gueteri tenonde gotyo.') },
    ],
    closing: L('Al doble de velocidad hacen falta cuatro veces más metros para parar. Conviene frenar antes.', 'Velocidad mokõi veces ramo, oikotevẽ irundy veces distancia opyta hag̃ua. Iporã refrena raẽ.'),
  },

  'caida-libre': {
    title: L('El mango y la hoja', 'Mango ha hogue'),
    steps: [
      { text: L('En el patio, un mango y una hoja se sueltan juntos desde la misma altura.', 'Korapýpe, peteĩ mango ha peteĩ hogue ojeheja oñondive peteĩchagua altura-gui.') },
      {
        text: L('Imaginá que no hay aire.', 'Eimo’ãmína ndaipóriha aire.'),
        ask: {
          q: L('Sin aire, ¿cuál llega primero al piso?', 'Aire’ỹre, ¿mávapa og̃uahẽ raẽ yvýpe?'),
          options: [L('El mango', 'Mango'), L('Llegan juntos', 'Og̃uahẽ oñondive'), L('La hoja', 'Hogue')],
          a: 1,
          yes: L('Sí. Sin aire, los dos ganan la misma velocidad cada segundo.', 'Heẽ. Aire’ỹre, mokõivéva velocidad okambia peteĩcha káda segundo.'),
          no: L('Parece que el mango gana porque pesa más. Pero sin aire la gravedad les cambia la velocidad igual: llegan juntos.', 'Ñaimo’ã mango og̃uahẽ raẽ ipohyivévagui. Ha katu aire’ỹre gravedad omoambue ivelocidad peteĩcha: og̃uahẽ oñondive.'),
        },
      },
      { text: L('Con aire es distinto: la hoja es liviana y ancha, el aire la frena mucho y tarda más.', 'Aire reheve ambueichagua: hogue vevúi ha ipe, aire ojoko hetave ha oipuru tiempo hetave.') },
      {
        text: L('Ahora calculá el tiempo del mango.', 'Ko’ág̃a ecalcula mango tiempo.'),
        ask: {
          q: L('Sin aire, ¿cuánto tarda en caer desde 4,9 m?', 'Aire’ỹre, ¿mboy tiempo-pe ho’a 4,9 m-gui?'),
          options: [N('2 s'), N('0,5 s'), N('1 s')],
          a: 2,
          yes: L('Sí: h = ½ · g · t², y ½ · 9,8 · 1² = 4,9 m.', 'Heẽ: h = ½ · g · t², ha ½ · 9,8 · 1² = 4,9 m.'),
          no: L('Probá con 1 s: ½ · 9,8 · 1² = 4,9 m. Justo la altura.', 'Eprobamína 1 s reheve: ½ · 9,8 · 1² = 4,9 m. Ha’e voi altura.'),
        },
      },
      { text: L('En ese segundo llega a 9,8 m/s, unos 35 km/h.', 'Upe segundo-pe og̃uahẽ 9,8 m/s-pe, 35 km/h rupi.') },
    ],
    closing: L('Sin aire, la masa no cambia el tiempo de caída. Con aire, la forma y el peso sí importan.', 'Aire’ỹre, masa nomoambuéi ho’a hag̃ua tiempo. Aire reheve, forma ha peso iñimportante.'),
  },

  'movimiento-parabolico': {
    title: L('El saque largo en la cancha del barrio', 'Saque puku barrio cancha-pe'),
    steps: [
      { text: L('En la cancha del barrio, alguien saca de arco y quiere que la pelota llegue lo más lejos posible. Siempre la patea a 20 m/s.', 'Barrio cancha-pe, peteĩva osaca arco-gui ha oipota pelota og̃uahẽ mombyryvéva. Ochuta akóinte 20 m/s-pe.') },
      {
        text: L('Elegí el ángulo, sin contar el aire.', 'Eiporavo ángulo, aire’ỹre.'),
        ask: {
          q: L('¿Con qué ángulo llega más lejos?', '¿Mba’e ángulo reheve og̃uahẽ mombyryvéta?'),
          options: [N('45°'), N('30°'), N('70°')],
          a: 0,
          yes: L('Sí: con 45° se reparten bien el tiempo en el aire y la velocidad hacia adelante.', 'Heẽ: 45° reheve oĩ porã tiempo aire-pe ha velocidad tenonde gotyo.'),
          no: L('Con poco ángulo cae enseguida; con mucho sube, pero avanza poco. El punto justo es 45°.', 'Ángulo michĩ reheve ho’a pya’e; tuicha reheve ojupi hetave ha katu oho sa’i tenonde gotyo. Iporãvéva 45°.'),
        },
      },
      { text: L('Con 20 m/s y 45°, cae a unos 41 m.', '20 m/s ha 45° reheve, ho’a 41 m rupi.') },
      {
        text: L('Probá con otros dos ángulos.', 'Eprobamína ambue mokõi ángulo.'),
        ask: {
          q: L('¿Con 30° o con 60° llega más lejos?', '¿30° térã 60° reheve og̃uahẽ mombyryve?'),
          options: [L('Con 30°', '30° reheve'), L('Con 60°', '60° reheve'), L('Llegan igual', 'Og̃uahẽ peteĩcha')],
          a: 2,
          yes: L('Sí: las dos caen a unos 35 m. Con 60° sube más y tarda más.', 'Heẽ: mokõivéva ho’a 35 m rupi. 60° reheve ojupi hetave ha oipuru tiempo hetave.'),
          no: L('La cuenta da lo mismo: sen 60° = sen 120°. Las dos caen a unos 35 m; cambian la altura y el tiempo.', 'Cálculo ome’ẽ peteĩcha: sen 60° = sen 120°. Mokõivéva ho’a 35 m rupi; okambia altura ha tiempo.'),
        },
      },
      { text: L('En la cancha de verdad, el aire y el viento cambian un poco el resultado.', 'Cancha añetépe, aire ha yvytu omoambue michĩmi resultado.') },
    ],
    closing: L('45° gana cuando la pelota sale y cae a la misma altura, sin aire y con la misma rapidez.', '45° ogana pelota osẽ ha ho’a ramo peteĩchagua altura-pe, aire’ỹre ha rapidez peteĩcha reheve.'),
  },

  'movimiento-circular': {
    title: L('La calesita', 'Calesita'),
    steps: [
      { text: L('Vas en la calesita, agarrando la baranda. La calesita gira siempre igual.', 'Reime calesita-pe, rejapyhy baranda. Calesita ojere akóinte peteĩcha.') },
      {
        text: L('Mirá la calesita desde el piso.', 'Ehecha calesita yvy guive.'),
        ask: {
          q: L('¿Hacia dónde es la fuerza que te hace girar?', '¿Moõ gotyo oho pe fuerza nembojeréva?'),
          options: [L('Hacia afuera', 'Okápe gotyo'), L('Hacia el centro', 'Centro gotyo'), L('Hacia adelante', 'Tenonde gotyo')],
          a: 1,
          yes: L('Sí: la baranda te tira hacia el centro, y por eso tu camino se va doblando.', 'Heẽ: baranda netira centro gotyo, ha upévare nde tape ojere.'),
          no: L('Sentís que te vas para afuera, pero la que te cambia el camino es la baranda, que te tira hacia el centro.', 'Reñandu reho okápe gotyo, ha katu omoambuéva nde tape ha’e baranda, netiráva centro gotyo.'),
        },
      },
      { text: L('Esa fuerza produce una aceleración hacia el centro: a = v² / r. Vas a la misma rapidez, pero cambiando de dirección.', 'Upe fuerza ome’ẽ aceleración centro gotyo: a = v² / r. Reho peteĩ rapidez-pe, ha katu remoambue rehóvo dirección.') },
      {
        text: L('Ahora imaginá que te soltás.', 'Ko’ág̃a eimo’ã rejepo’iha.'),
        ask: {
          q: L('Si te soltaras de golpe, ¿hacia dónde saldrías?', 'Rejepo’i ramo sapy’a, ¿moõ gotyo resẽta?'),
          options: [L('Por la tangente', 'Tangente rupi'), L('Derecho hacia afuera, desde el centro', 'Derecho okápe gotyo, centro guive'), L('Seguirías en círculo', 'Reho gueteri círculo-pe')],
          a: 0,
          yes: L('Sí: seguís con la velocidad que llevabas en ese instante, en línea recta: la tangente.', 'Heẽ: reho gueteri reguereko va’ekue velocidad reheve upe instante-pe, línea recta: tangente.'),
          no: L('Sin la baranda, nada te cambia el camino: seguís derecho, en la dirección en que ibas. Esa es la tangente.', 'Baranda’ỹre, mba’eve nomoambuéi nde tape: reho derecho, reho hague gotyo. Upéva tangente.'),
        },
      },
      { text: L('La «fuerza centrífuga» es lo que siente quien gira: solo se usa al mirar todo desde la calesita.', 'Pe «fuerza centrífuga» ha’e ojereva oñandúva: ojepuru jahechávo opaite calesita guive año.') },
    ],
    closing: L('Para girar hace falta una fuerza hacia el centro. Sin ella, seguís derecho.', 'Ñajere hag̃ua oikotevẽ fuerza centro gotyo. Upéva’ỹre, reho derecho.'),
  },

  'parabolico-progresivo': {
    title: L('El penal', 'Penal'),
    steps: [
      { text: L('Penal en la cancha. La línea del arco está a 11 m y el travesaño a 2,44 m de altura. La pelota sale a 20 m/s.', 'Penal cancha-pe. Arco línea oĩ 11 m-pe ha travesaño 2,44 m yvate. Pelota osẽ 20 m/s-pe.') },
      {
        text: L('Primero predecí, sin aire ni arquero.', 'Ere raẽ mba’e oikótapa, aire ha arquero’ỹre.'),
        ask: {
          q: L('Si sale con 30°, ¿qué pasa?', 'Osẽramo 30° reheve, ¿mba’épa oiko?'),
          options: [L('Entra', 'Oike'), L('Pica antes de la línea', 'Opika línea mboyve'), L('Se va por arriba', 'Ohasa travesaño ári')],
          a: 2,
          yes: L('Sí: a los 11 m va a unos 4,4 m de altura, bien por arriba del travesaño.', 'Heẽ: 11 m-pe oĩ 4,4 m rupi yvate, travesaño ári mombyry.'),
          no: L('Hacé la cuenta: a los 11 m va a unos 4,4 m, muy por encima de los 2,44 m del travesaño.', 'Ejapo cálculo: 11 m-pe oĩ 4,4 m rupi, travesaño 2,44 m-gui yvateterei.'),
        },
      },
      { text: L('El método: primero el tiempo, t = x / (v₀ · cos θ). Después la altura, y = v₀ · sen θ · t − ½ g · t².', 'Método: raẽ tiempo, t = x / (v₀ · cos θ). Upéi altura, y = v₀ · sen θ · t − ½ g · t².') },
      {
        text: L('Ahora sale más bajo.', 'Ko’ág̃a osẽ iguýpeve.'),
        ask: {
          q: L('Con 16°, ¿entra?', '16° reheve, ¿oikéta?'),
          options: [L('No, se va por arriba', 'Nahániri, ohasa ári'), L('Sí, entra', 'Heẽ, oike'), L('No, pica antes', 'Nahániri, opika raẽ')],
          a: 1,
          yes: L('Sí: llega en 0,57 s a 1,55 m de altura, debajo del travesaño.', 'Heẽ: og̃uahẽ 0,57 s-pe 1,55 m yvate, travesaño guýpe.'),
          no: L('t = 11 / (20 · cos 16°) ≈ 0,57 s, y la altura queda en 1,55 m: debajo de 2,44 m y sobre el piso.', 't = 11 / (20 · cos 16°) ≈ 0,57 s, ha altura osẽ 1,55 m: 2,44 m guýpe ha yvy ári.'),
        },
      },
      { text: L('En un partido hay además aire, efecto y arquero. La cuenta te dice la altura, no si lo atajan.', 'Partido añetépe oĩ avei aire, efecto ha arquero. Cálculo he’i altura, nde’íri oatajátapa.') },
    ],
    closing: L('Para saber si entra, calculá la altura justo en la línea: primero el tiempo, después la altura.', 'Reikuaa hag̃ua oikétapa, ecalcula altura línea-pe voi: raẽ tiempo, upéi altura.'),
  },

  newton: {
    title: L('La carretilla en la obra', 'Carretilla obra-pe'),
    steps: [
      { text: L('En una obra hay que subir una carretilla cargada de 40 kg. Se puede levantarla o empujarla por una rampa de 10°.', 'Obra-pe ojehupiva’erã peteĩ carretilla henyhẽva, 40 kg. Ikatu ojehupi voi térã oñemyaña rampa 10° rupi.') },
      {
        text: L('Pensá con qué forma cuesta menos.', 'Epensamína mba’éichapa hasy’ỹveta.'),
        ask: {
          q: L('¿Con cuál se hace menos fuerza?', '¿Mávape ojejapo fuerza michĩve?'),
          options: [L('Levantándola', 'Ojehupívo'), L('Es lo mismo', 'Peteĩcha'), L('Empujándola por la rampa', 'Oñemyañávo rampa rupi')],
          a: 2,
          yes: L('Sí: en la rampa solo una parte del peso tira hacia abajo a lo largo.', 'Heẽ: rampa-pe peso parte año oho iguýpe gotyo rampa pukukue.'),
          no: L('Levantarla es sostener todo el peso. En la rampa, la rampa sostiene una parte y vos hacés solo una fracción.', 'Ñahupi ramo jaguereko opa peso. Rampa-pe, rampa ojoko peteĩ parte ha nde rejapo parte michĩ año.'),
        },
      },
      { text: L('Levantarla pide todo el peso: 40 × 9,8 = 392 N. Por la rampa sin roce: 392 × sen 10° ≈ 68 N.', 'Ñahupi ojerure opa peso: 40 × 9,8 = 392 N. Rampa rupi roce’ỹre: 392 × sen 10° ≈ 68 N.') },
      {
        text: L('Ahora hay roce, con μ = 0,1.', 'Ko’ág̃a oĩ roce, μ = 0,1.'),
        ask: {
          q: L('A velocidad constante, ¿la fuerza en la rampa es mayor o menor que 68 N?', 'Velocidad constante-pe, ¿fuerza rampa-pe tuichave térã michĩve 68 N-gui?'),
          options: [L('Mayor', 'Tuichave'), L('Menor', 'Michĩve'), L('Igual', 'Peteĩcha')],
          a: 0,
          yes: L('Sí: además de la parte del peso hay que vencer el roce. Da unos 107 N.', 'Heẽ: peso parte ári ojehupytyva’erã roce avei. Osẽ 107 N rupi.'),
          no: L('El roce se opone al avance, así que hay que sumarlo. Con μ = 0,1 salen unos 107 N.', 'Roce ombotove movimiento, upévare ñasuma. μ = 0,1 reheve osẽ 107 N rupi.'),
        },
      },
      { text: L('La rampa no regala trabajo: hacés menos fuerza, pero empujás por un camino más largo.', 'Rampa nome’ẽi trabajo rei: rejapo fuerza michĩve, ha katu remyaña tape pukuve.') },
    ],
    closing: L('A velocidad constante, tu fuerza compensa la parte del peso a lo largo de la rampa y el roce.', 'Velocidad constante-pe, nde fuerza ocompensa peso parte rampa pukukue ha roce.'),
  },

  'fuerzas-paralelas': {
    title: L('La bolsa de mandioca en un palo', 'Mandi’o vosa yvyráre'),
    steps: [
      { text: L('Dos personas llevan una bolsa de mandioca de 20 kg colgada de un palo de 2 m, apoyado en un hombro de cada una. El palo va horizontal y no contamos su peso.', 'Mokõi tapicha ogueraha mandi’o vosa 20 kg, osãingóva yvyra 2 m-re, peteĩteĩ iati’y ári. Yvyra oho horizontal ha ipeso ndojeipapái.') },
      {
        text: L('La bolsa cuelga más cerca de quien va adelante.', 'Vosa osãingo hi’aguĩve tenonde ohóva gotyo.'),
        ask: {
          q: L('¿Quién sostiene más?', '¿Mávapa ogueraha hetave?'),
          options: [L('Quien va atrás', 'Tapykue ohóva'), L('Quien va adelante', 'Tenonde ohóva'), L('Los dos lo mismo', 'Mokõivéva peteĩcha')],
          a: 1,
          yes: L('Sí: quien está más cerca de la bolsa sostiene más.', 'Heẽ: vosa-gui hi’aguĩvéva ogueraha hetave.'),
          no: L('Pensá en el extremo: si la bolsa tocara el hombro de adelante, casi todo el peso lo llevaría esa persona.', 'Epensamína: vosa opoko ramo tenonde ati’y rehe, haimete opa peso ogueraha upe tapicha.'),
        },
      },
      { text: L('La bolsa pesa 20 × 9,8 = 196 N. Está a 0,5 m de quien va adelante y a 1,5 m de quien va atrás.', 'Vosa ipohýi 20 × 9,8 = 196 N. Oĩ 0,5 m tenonde ohóvagui ha 1,5 m tapykue ohóvagui.') },
      {
        text: L('Repartí el peso.', 'Emboja’o peso.'),
        ask: {
          q: L('¿Cuánta fuerza hace quien va adelante?', '¿Mboy fuerza ojapo tenonde ohóva?'),
          options: [N('147 N'), N('98 N'), N('49 N')],
          a: 0,
          yes: L('Sí: F = 196 × 1,5 / 2 = 147 N. Atrás quedan 49 N.', 'Heẽ: F = 196 × 1,5 / 2 = 147 N. Tapykuépe opyta 49 N.'),
          no: L('Se usa la distancia al otro apoyo: F = 196 × 1,5 / 2 = 147 N. Quien está más cerca carga más.', 'Ojepuru distancia ambue apoyo peve: F = 196 × 1,5 / 2 = 147 N. Hi’aguĩvéva ogueraha hetave.'),
        },
      },
      { text: L('Las dos fuerzas suman el peso: 147 + 49 = 196 N.', 'Mokõi fuerza suma ha’e peso: 147 + 49 = 196 N.') },
    ],
    closing: L('Para repartir parejo, la bolsa va justo en el medio del palo.', 'Ñamboja’o porã hag̃ua, vosa oĩva’erã yvyra mbytetépe.'),
  },

  momento: {
    title: L('El subibaja', 'Subibaja'),
    steps: [
      { text: L('En la plaza hay un subibaja con el apoyo en el medio. Se sientan una persona de 60 kg y otra de 40 kg. No contamos el peso de la tabla.', 'Plaza-pe oĩ subibaja apoyo mbytépe. Oguapy peteĩ tapicha 60 kg ha ambue 40 kg. Tabla peso ndojeipapái.') },
      {
        text: L('Primero las dos a la misma distancia.', 'Raẽ mokõivéva peteĩchagua distancia-pe.'),
        ask: {
          q: L('Si las dos se sientan igual de lejos del apoyo, ¿qué pasa?', 'Oguapýramo mokõivéva peteĩchagua distancia-pe apoyo-gui, ¿mba’épa oiko?'),
          options: [L('Queda equilibrado', 'Oĩ equilibrio-pe'), L('Baja el lado de 40 kg', 'Oguejy 40 kg lado'), L('Baja el lado de 60 kg', 'Oguejy 60 kg lado')],
          a: 2,
          yes: L('Sí: a igual distancia, más peso hace más momento.', 'Heẽ: peteĩchagua distancia-pe, peso tuichavéva ojapo momento tuichave.'),
          no: L('A igual distancia manda el peso: el lado de 60 kg hace girar más y baja.', 'Distancia peteĩcha ramo omanda peso: 60 kg lado ombojere hetave ha oguejy.'),
        },
      },
      { text: L('La persona de 40 kg se sienta a 1,5 m. Su momento es 40 × 9,8 × 1,5 = 588 N·m.', 'Tapicha 40 kg oguapy 1,5 m-pe. Imomento ha’e 40 × 9,8 × 1,5 = 588 N·m.') },
      {
        text: L('Ahora buscá el equilibrio.', 'Ko’ág̃a eheka equilibrio.'),
        ask: {
          q: L('¿A qué distancia tiene que sentarse la persona de 60 kg?', '¿Mboy metro-pe oguapyva’erã tapicha 60 kg?'),
          options: [N('1,5 m'), N('1 m'), N('2,25 m')],
          a: 1,
          yes: L('Sí: 60 × 9,8 × 1 = 588 N·m. Momentos iguales, equilibrio.', 'Heẽ: 60 × 9,8 × 1 = 588 N·m. Momento peteĩcha, equilibrio.'),
          no: L('Tiene que dar 588 N·m: 588 / (60 × 9,8) = 1 m. Quien pesa más va más cerca.', 'Osẽva’erã 588 N·m: 588 / (60 × 9,8) = 1 m. Ipohýivéva oguapy hi’aguĩve.'),
        },
      },
      { text: L('La misma idea sirve con una llave: cuanto más larga, más momento con la misma fuerza.', 'Upe idea oservi llave ndive avei: ipukuve ramo, momento hetave peteĩ fuerza reheve.') },
    ],
    closing: L('Para equilibrar no alcanza mirar el peso: cuenta el peso por la distancia al apoyo.', 'Oĩ hag̃ua equilibrio ndaha’éi peso año: iñimportante peso × distancia apoyo guive.'),
  },

  trabajo: {
    title: L('El auto que se quedó', 'Auto opytava’ekue'),
    steps: [
      { text: L('Un auto se quedó en la calle y lo empujan 10 m hasta la esquina.', 'Peteĩ auto opyta calle-pe ha oñemyaña 10 m esquina peve.') },
      {
        text: L('Mirá hacia dónde empujan y hacia dónde avanza.', 'Ehecha moõ gotyo omyaña ha moõ gotyo oho.'),
        ask: {
          q: L('El empuje, ¿hace trabajo positivo, negativo o cero?', 'Ñemyaña fuerza, ¿ojapo trabajo positivo, negativo térã cero?'),
          options: [L('Negativo', 'Negativo'), L('Positivo', 'Positivo'), L('Cero', 'Cero')],
          a: 1,
          yes: L('Sí: empujan justo hacia donde avanza el auto.', 'Heẽ: omyaña auto oho gotyo voi.'),
          no: L('Empujan hacia donde el auto avanza, así que su fuerza ayuda: el trabajo es positivo.', 'Omyaña auto oho gotyo, upévare ifuerza oipytyvõ: trabajo positivo.'),
        },
      },
      { text: L('Empujan con 300 N y el roce hace 200 N en contra. Trabajo del empuje: 300 × 10 = 3000 J. Del roce: −2000 J.', 'Omyaña 300 N reheve ha roce ojapo 200 N rovái. Ñemyaña trabajo: 300 × 10 = 3000 J. Roce-pegua: −2000 J.') },
      {
        text: L('Falta otra fuerza: el peso.', 'Ofalta ambue fuerza: peso.'),
        ask: {
          q: L('En una calle plana, ¿qué trabajo hace el peso del auto?', 'Calle pe-pe, ¿mba’e trabajo ojapo auto peso?'),
          options: [L('Positivo', 'Positivo'), L('Negativo', 'Negativo'), L('Cero', 'Cero')],
          a: 2,
          yes: L('Sí: el peso va hacia abajo y el auto avanza de costado: 90°.', 'Heẽ: peso oho iguýpe gotyo ha auto oho tenonde gotyo: 90°.'),
          no: L('El peso apunta hacia abajo y el auto avanza horizontal: forman 90°, y cos 90° = 0.', 'Peso oho iguýpe gotyo ha auto oho horizontal: ángulo 90°, ha cos 90° = 0.'),
        },
      },
      { text: L('El trabajo total es 3000 − 2000 = 1000 J. Como es positivo, el auto gana velocidad.', 'Trabajo total ha’e 3000 − 2000 = 1000 J. Positivo-gui, auto ohupyty velocidad.') },
    ],
    closing: L('El trabajo motor ayuda y el resistente frena. Para saber si acelera, mirá el trabajo total.', 'Trabajo motor oipytyvõ ha resistente ojoko. Reikuaa hag̃ua oaceleratapa, ehecha trabajo total.'),
  },

  potencia: {
    title: L('La bomba del tanque', 'Tanque bomba'),
    steps: [
      { text: L('Hay que llenar un tanque de 600 L que está a 8 m de altura. Un litro de agua tiene 1 kg.', 'Oñemyenyhẽva’erã peteĩ tanque 600 L oĩva 8 m yvate. Peteĩ litro y oguereko 1 kg.') },
      {
        text: L('Hay dos bombas para elegir.', 'Oĩ mokõi bomba jaiporavo hag̃ua.'),
        ask: {
          q: L('Una lo llena en 4 minutos y otra en 8. ¿Cuál necesita más potencia?', 'Peteĩ omyenyhẽ 4 minuto-pe ha ambue 8 minuto-pe. ¿Mávapa oikotevẽ potencia hetave?'),
          options: [L('La de 4 minutos', '4 minuto-pegua'), L('La de 8 minutos', '8 minuto-pegua'), L('Las dos igual', 'Mokõivéva peteĩcha')],
          a: 0,
          yes: L('Sí: hacen el mismo trabajo, pero en menos tiempo hace falta más potencia.', 'Heẽ: ojapo peteĩ trabajo, ha katu tiempo sa’ivépe oikotevẽ potencia hetave.'),
          no: L('Las dos suben la misma agua, así que hacen el mismo trabajo. La que lo hace en menos tiempo necesita más potencia.', 'Mokõivéva ohupi peteĩchagua y, upévare ojapo peteĩ trabajo. Ojapóva tiempo sa’ivépe oikotevẽ potencia hetave.'),
        },
      },
      { text: L('El trabajo para subirla es m · g · h = 600 × 9,8 × 8 = 47 040 J.', 'Trabajo ñahupi hag̃ua ha’e m · g · h = 600 × 9,8 × 8 = 47 040 J.') },
      {
        text: L('Ahora la potencia de la bomba rápida.', 'Ko’ág̃a bomba pya’éva potencia.'),
        ask: {
          q: L('En 4 minutos (240 s), ¿qué potencia útil hace falta?', '4 minuto-pe (240 s), ¿mboy potencia útil oikotevẽ?'),
          options: [N('11 760 W'), N('196 W'), N('47 040 W')],
          a: 1,
          yes: L('Sí: 47 040 / 240 = 196 W.', 'Heẽ: 47 040 / 240 = 196 W.'),
          no: L('Dividí el trabajo por el tiempo en segundos: 47 040 / 240 = 196 W.', 'Edividi trabajo tiempo segundo-pegua rehe: 47 040 / 240 = 196 W.'),
        },
      },
      { text: L('El motor gasta más: con 50 % de rendimiento consume 392 W. Lo que sobra se va, sobre todo, en calor.', 'Motor oipuru hetave: rendimiento 50 % ramo, oipuru 392 W. Hembýva oho, sobre todo, calor-ramo.') },
    ],
    closing: L('Potencia es trabajo por segundo. Para elegir una bomba, mirá también su rendimiento.', 'Potencia ha’e trabajo káda segundo. Reiporavo hag̃ua bomba, ehecha avei irendimiento.'),
  },

  energia: {
    title: L('La loma en bici', 'Loma bici-pe'),
    steps: [
      { text: L('Subiste una loma de 5 m en bici y ahora bajás sin pedalear.', 'Rejupi peteĩ loma 5 m bici-pe ha ko’ág̃a reguejy repedalea’ỹre.') },
      {
        text: L('Cada vez vas más rápido.', 'Reho pya’eve ohóvo.'),
        ask: {
          q: L('¿De dónde sale esa velocidad?', '¿Moõguipa osẽ upe velocidad?'),
          options: [L('Del aire', 'Aire-gui'), L('De la masa de la bici', 'Bici masa-gui'), L('De la altura', 'Altura-gui')],
          a: 2,
          yes: L('Sí: la energía potencial de arriba se va volviendo cinética.', 'Heẽ: yvate energía potencial oiko ohóvo cinética-ramo.'),
          no: L('Arriba tenés energía potencial. Al bajar, esa energía pasa a movimiento.', 'Yvate reguereko energía potencial. Reguejy jave, upe energía oiko movimiento-ramo.'),
        },
      },
      { text: L('Si vos y la bici son 70 kg, arriba hay 70 × 9,8 × 5 = 3430 J de energía potencial.', 'Nde ha bici 70 kg ramo, yvate oĩ 70 × 9,8 × 5 = 3430 J energía potencial.') },
      {
        text: L('Calculá la velocidad abajo.', 'Ecalcula velocidad yvýpe.'),
        ask: {
          q: L('Sin rozamiento, ¿con qué velocidad llegás abajo?', 'Rozamiento’ỹre, ¿mba’e velocidad-pe reg̃uahẽta yvýpe?'),
          options: [L('Unos 9,9 m/s', '9,9 m/s rupi'), L('Unos 49 m/s', '49 m/s rupi'), L('Unos 5 m/s', '5 m/s rupi')],
          a: 0,
          yes: L('Sí: v = √(2 · 9,8 · 5) ≈ 9,9 m/s, casi 36 km/h.', 'Heẽ: v = √(2 · 9,8 · 5) ≈ 9,9 m/s, 36 km/h aguĩ.'),
          no: L('Igualá ½·m·v² con m·g·h: v = √(2 · 9,8 · 5) = √98 ≈ 9,9 m/s. La masa se cancela.', 'Emoĩ peteĩcha ½·m·v² ha m·g·h: v = √(2 · 9,8 · 5) = √98 ≈ 9,9 m/s. Masa ocancela.'),
        },
      },
      { text: L('Con rozamiento llegás más despacio: una parte pasa a energía térmica en las ruedas, los frenos y el aire.', 'Rozamiento reheve reg̃uahẽ mbeguevéva: peteĩ parte ohasa energía térmica-pe rueda, freno ha aire-pe.') },
    ],
    closing: L('La energía no desaparece: cambia de forma. Con una loma más alta, abajo vas más rápido.', 'Energía ndokañýi: okambia iforma. Loma ijyvateve ramo, yvýpe reho pya’eve.'),
  },

  pascal: {
    title: L('El gato en la gomería', 'Gato gomería-pe'),
    steps: [
      { text: L('En una gomería hay que levantar un lado de un auto: unos 4900 N.', 'Gomería-pe ojehupiva’erã peteĩ auto lado: 4900 N rupi.') },
      {
        text: L('El pistón grande del gato tiene 25 veces más área que el chico.', 'Gato pistón tuicha oguereko 25 veces área hetave michĩ-gui.'),
        ask: {
          q: L('¿Con cuánta fuerza hay que empujar el pistón chico?', '¿Mboy fuerza-pe oñemyañava’erã pistón michĩ?'),
          options: [N('980 N'), N('196 N'), N('4900 N')],
          a: 1,
          yes: L('Sí: misma presión, 25 veces menos área, 25 veces menos fuerza.', 'Heẽ: presión peteĩcha, área 25 veces michĩve, fuerza 25 veces michĩve.'),
          no: L('La presión es la misma en los dos pistones: F = 4900 / 25 = 196 N.', 'Presión peteĩcha mokõive pistón-pe: F = 4900 / 25 = 196 N.'),
        },
      },
      { text: L('El líquido encerrado transmite la presión igual a todos lados: por eso el grande empuja con 25 veces más fuerza.', 'Líquido oñembotýva ogueraha presión peteĩcha opa hendápe: upévare pistón tuicha fuerza 25 veces tuichave.') },
      {
        text: L('Ahora mirá cuánto se mueve cada pistón.', 'Ko’ág̃a ehecha mboýpa omýi káda pistón.'),
        ask: {
          q: L('Para subir el auto 2 cm, ¿cuánto recorre el pistón chico?', 'Ojehupi hag̃ua auto 2 cm, ¿mboýpa oguata pistón michĩ?'),
          options: [N('2 cm'), N('0,08 cm'), N('50 cm')],
          a: 2,
          yes: L('Sí: 25 veces más, 50 cm. En la práctica se hace con varios bombeos.', 'Heẽ: 25 veces hetave, 50 cm. Añetehápe ojejapo heta bombeo reheve.'),
          no: L('El líquido que sube el grande sale del chico: área 25 veces menor, recorrido 25 veces mayor: 2 × 25 = 50 cm.', 'Líquido ohupíva tuicha osẽ michĩ-gui: área 25 veces michĩve, oguata 25 veces hetave: 2 × 25 = 50 cm.'),
        },
      },
      { text: L('No hay energía regalada: 196 N × 0,5 m = 98 J, igual que 4900 N × 0,02 m = 98 J.', 'Ndaipóri energía rei: 196 N × 0,5 m = 98 J, ha 4900 N × 0,02 m = 98 J avei.') },
    ],
    closing: L('El gato cambia fuerza por distancia: con poca fuerza se levanta mucho peso, bombeando más.', 'Gato omoambue fuerza distancia rehe: fuerza michĩ reheve ojehupi peso tuicha, ojebombea ramo hetave.'),
  },
};
