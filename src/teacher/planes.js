// Cómo dar cada uno de los 13 contenidos: la respuesta corta que se muestra al
// final en el proyector, las fórmulas que la acompañan y tres pasos por cada
// forma de darlo (con proyector, sin internet, para casa).
//
// Los pasos nombran lo que hay de verdad en cada contenido: su pregunta, lo que
// se mueve en su simulador y su caso (curriculum/cases.js). Cada número está
// calculado y se comprueba en tests/teacher-logic.test.js. `formulas` tiene que
// coincidir con fórmulas del tema (curriculum/topics). Jopara: borrador.

const L = (es, gn) => ({ es, gn });

export const PLANES = {
  mru: {
    respuesta: L('La distancia dividida por la velocidad: t = d / v. A 10 m/s, 75 m son 7,5 segundos.',
      'Distancia oñedividíva velocidad rehe: t = d / v. 10 m/s-pe, 75 m ha’e 7,5 segundo.'),
    formulas: ['t = d / v', 'd = v · t'],
    proyector: [
      L('Proyectá la pregunta: va a 10 m/s y la parada está a 75 m. Que arriesguen cuánto tarda.', 'Eproyecta porandu: oho 10 m/s-pe ha parada oĩ 75 m-pe. Toadivina mboy tiempo-pe og̃uahẽ.'),
      L('Poné en marcha el simulador como arranca (10 m/s, 75 m): llega en 7,5 s.', 'Emomýi simulador oĩháicha (10 m/s, 75 m): colectivo og̃uahẽ 7,5 s-pe.'),
      L('Mostrá la respuesta. Que calculen con 5 m/s y después lo comprueben en el simulador: 15 s.', 'Ehechauka respuesta. Tocalcula 5 m/s reheve ha upéi tohecha simulador-pe: 15 s.'),
    ],
    papel: [
      L('Dibujá en el pizarrón la calle, el colectivo y la parada a 150 m.', 'Edibuja pizarrón-pe tape, colectivo ha parada 150 m-pe.'),
      L('A 10 m/s, que marquen dónde va a los 5, 10 y 15 s.', '10 m/s-pe, tomarca moõpa oĩ 5, 10 ha 15 s-pe.'),
      L('Cierren con t = d / v y prueben con 15 m/s: 10 s.', 'Pemboty t = d / v reheve ha peha’ã 15 m/s: 10 s.'),
    ],
    casa: [
      L('Mandá el aviso: la pregunta del colectivo, y que midan los metros hasta la esquina y el tiempo.', 'Emondo aviso: colectivo porandu, ha tomedi mboy metro oĩ esquina peve ha mboy tiempo.'),
      L('En casa: anotar los metros hasta la esquina y cuánto tardan caminando parejo.', 'Óga-pe: tohai mboy metro oĩ esquina peve ha mboy tiempo-pe og̃uahẽ oguatávo.'),
      L('En clase, calculen la velocidad de cada caminata: v = d / t.', 'Clase-pe, pecalcula velocidad: v = d / t.'),
    ],
  },

  mruv: {
    respuesta: L('La velocidad baja lo mismo cada segundo hasta cero, sin volver atrás. De 20 m/s, a 4 m/s²: 5 s y 50 m.',
      'Velocidad oguejy peteĩcha káda segundo cero peve, ndojevýi tapykue. 20 m/s, 4 m/s²: 5 s ha 50 m.'),
    formulas: ['v = v0 + a · t', 'd = v0² / (2 · |a|)'],
    proyector: [
      L('Proyectá la moto: va a 20 m/s y pierde 4 m/s cada segundo. ¿Cuándo para?', 'Eproyecta moto: oho 20 m/s-pe ha operde 4 m/s káda segundo. ¿Araka’épa opyta?'),
      L('En el simulador, frená como arranca (20 m/s y 4 m/s²). Miren: 5 s y 50 m.', 'Simulador-pe, efrena oĩháicha (20 m/s ha 4 m/s²). Pehecha: 5 s ha 50 m.'),
      L('Bajen a 10 m/s: que arriesguen los metros antes de verlo (son 12,5 m).', 'Pemboguejy 10 m/s-pe: toadivina umi metro ohecha mboyve (12,5 m).'),
    ],
    papel: [
      L('Escribí en el pizarrón 12, 9, 6, 3, 0 y preguntá qué pasa cada segundo.', 'Ehai pizarrón-pe 12, 9, 6, 3, 0 ha eporandu mba’épa oiko káda segundo.'),
      L('Que dibujen v–t y saquen el área debajo de la recta: 24 m.', 'Todibuja v–t ha toseka área línea guýpe: 24 m.'),
      L('Cierren: al doble de velocidad, cuatro veces más metros para parar.', 'Pemboty: velocidad mokõi veces ramo, irundy veces metro opyta hag̃ua.'),
    ],
    casa: [
      L('Mandá el aviso: la pregunta de la moto, y que hagan rodar una pelota y miren cómo frena.', 'Emondo aviso: moto porandu, ha tombojere peteĩ pelota ha toma’ẽ mba’éichapa opyta.'),
      L('En casa: hacer rodar una pelota y contar cómo va perdiendo velocidad.', 'Óga-pe: tombojere peteĩ pelota ha toma’ẽ mba’éichapa oguejy ivelocidad.'),
      L('En clase: ¿frenó parejo? ¿Cómo lo sabrían midiendo?', 'Clase-pe: ¿ofrena parejo piko? ¿Mba’éichapa reikuaáta remedívo?'),
    ],
  },

  'caida-libre': {
    respuesta: L('Sin aire llegan juntos: todo cae con g = 9,8 m/s². Desde 5 m, 1,01 s. Con aire, la hoja tarda más.',
      'Aire’ỹre og̃uahẽ oñondive: opavave ho’a g = 9,8 m/s². 5 m-gui, 1,01 s. Aire reheve hogue oipuru tiempo hetave.'),
    formulas: ['t = √(2h / g)', 'v = g · t'],
    proyector: [
      L('Proyectá la pregunta y que voten: ¿el mango, la hoja o juntos?', 'Eproyecta porandu ha tovota: ¿mango, hogue térã oñondive?'),
      L('El simulador arranca en 5 m. Que arriesguen el tiempo y soltalos sin aire: 1,01 s.', 'Simulador oñepyrũ 5 m-pe. Toadivina tiempo ha eheja ho’a aire’ỹre: 1,01 s.'),
      L('Poné el aire, soltalos de nuevo y preguntá por qué cambió. Después mostrá la respuesta.', 'Emoĩ aire, eheja ho’a jey ha eporandu mba’érepa iñambue. Upéi ehechauka respuesta.'),
    ],
    papel: [
      L('Soltá juntas una hoja y una goma de borrar. ¿Cuál llega primero?', 'Eheja ho’a oñondive peteĩ hoja ha peteĩ goma. ¿Mávapa og̃uahẽ raẽ?'),
      L('Hacé un bollo con la hoja y repetí: ahora llegan casi juntas.', 'Emboapu’a hoja ha ejapo jey: ko’ág̃a og̃uahẽ haimete oñondive.'),
      L('Charlen qué cambió (el aire, no el peso) y calculen 4,9 m: 1 s.', 'Peñemongeta mba’épa okambia (aire, ndaha’éi peso) ha pecalcula 4,9 m: 1 s.'),
    ],
    casa: [
      L('Mandá el aviso al grupo: ¿mango u hoja? Que contesten antes de probar.', 'Emondo aviso grupo-pe: ¿mango térã hogue? Tombohovái oha’ã mboyve.'),
      L('En casa: soltar dos cosas que no se rompan desde la misma altura.', 'Óga-pe: toheja ho’a mokõi mba’e ndojekáiva peteĩchagua altura-gui.'),
      L('En clase: ¿cuáles llegaron juntas y a cuáles las frenó el aire?', 'Clase-pe: ¿mávapa og̃uahẽ oñondive ha mávapa aire ombopyta?'),
    ],
  },

  'movimiento-parabolico': {
    respuesta: L('Con 45°, si sale y cae a la misma altura, sin aire y con la misma rapidez. A 15 m/s, unos 23 m.',
      '45° reheve, osẽ ha ho’a ramo peteĩchagua altura-pe, aire’ỹre, peteĩchagua rapidez-pe. 15 m/s-pe, 23 m rupi.'),
    formulas: ['R = v0² · sen(2θ) / g', 'H_{máx} = v0² · sen²θ / (2g)'],
    proyector: [
      L('Proyectá la pregunta y que elijan un ángulo: 30°, 45° o 70°.', 'Eproyecta porandu ha toiporavo peteĩ ángulo: 30°, 45° térã 70°.'),
      L('En el simulador (15 m/s desde el piso), lanzá con esos tres ángulos.', 'Simulador-pe (15 m/s, yvýgui), emombo umi mbohapy ángulo reheve.'),
      L('Probá 30° y 60°: los dos llegan a unos 19,9 m. Mostrá la respuesta.', 'Eha’ã 30° ha 60°: mokõive og̃uahẽ 19,9 m rupi. Ehechauka respuesta.'),
    ],
    papel: [
      L('En el patio, tiren una pelota de papel con envión parecido y distinto ángulo.', 'Korapýpe, pemombo peteĩ kuatia pelota peteĩchagua mbarete ha ambue ángulo-pe.'),
      L('Marquen dónde cae cada tiro: bajo, medio y alto.', 'Pemarka moõpa ho’a káda tiro: karape, mbytépe ha yvate.'),
      L('En el pizarrón, separen: horizontal parejo, vertical con g.', 'Pizarrón-pe, pemboja’o: horizontal parejo, vertical g reheve.'),
    ],
    casa: [
      L('Mandá el aviso al grupo con la pregunta del saque largo.', 'Emondo aviso grupo-pe saque puku porandu reheve.'),
      L('En casa: dibujar el camino de un pase largo y marcar lo más alto.', 'Óga-pe: todibuja peteĩ pase puku rape ha tomarca yvateveha.'),
      L('En clase: arriba de todo, ¿qué velocidad le queda a la pelota?', 'Clase-pe: yvateveha-pe, ¿mba’e velocidad-pa opyta pelota-pe?'),
    ],
  },

  'movimiento-circular': {
    respuesta: L('Una fuerza hacia el centro: la baranda y el asiento te empujan. Si te soltás, salís por la tangente.',
      'Peteĩ fuerza mbytépe gotyo: baranda ha apyka nde ñembotýta. Repoi ramo, resẽ tangente rupi.'),
    formulas: ['a_{c} = v² / r', 'v = ω · r'],
    proyector: [
      L('Proyectá la calesita: ¿hacia dónde va la fuerza que te hace girar?', 'Eproyecta calesita: ¿moõ gotyopa fuerza ndejere hag̃ua?'),
      L('En el simulador, pasá la vuelta de 4 s a 2 s: la aceleración se hace 4 veces mayor.', 'Simulador-pe, emboguejy vuelta 4 s-gui 2 s-pe: aceleración 4 veces tuichave.'),
      L('Soltá y miren por dónde sale: derecho, por la tangente.', 'Epoi ha pehecha moõ rupipa osẽ: tenonde gotyo, tangente rupi.'),
    ],
    papel: [
      L('Atá un bollo de papel a un hilo y hacelo girar despacio, lejos de las caras.', 'Eñapytĩ peteĩ kuatia apu’a peteĩ hilo-pe ha embojere mbeguemi, továgui mombyry.'),
      L('Soltalo y que dibujen por dónde salió.', 'Epoi ha todibuja moõ rupipa osẽ.'),
      L('En el pizarrón: el hilo tira siempre hacia el centro. a = v² / r.', 'Pizarrón-pe: hilo ohala akóinte mbytépe gotyo. a = v² / r.'),
    ],
    casa: [
      L('Mandá el aviso al grupo con la pregunta de la calesita.', 'Emondo aviso grupo-pe calesita porandu reheve.'),
      L('En casa: pensar en una curva en auto. ¿Hacia dónde los empuja el asiento?', 'Óga-pe: toñe’ẽ peteĩ curva-re auto-pe. ¿Moõ gotyopa omuña chupekuéra apyka?'),
      L('En clase: ¿por qué conviene bajar la velocidad antes de una curva?', 'Clase-pe: ¿mba’érepa iporã ñamboguejy velocidad curva mboyve?'),
    ],
  },

  'parabolico-progresivo': {
    respuesta: L('Depende del ángulo. A 20 m/s, con 16° entra y con 30° se va por arriba: calculá la altura en la línea.',
      'Ángulo rehe odepende. 20 m/s-pe, 16° reheve oike ha 30° reheve ohasa yvate: ecalcula altura línea-pe.'),
    formulas: ['t = x / v_{x}', 'y = v0 · sen θ · t − ½ g · t²'],
    proyector: [
      L('Proyectá el penal: 11 m y travesaño a 2,44 m. ¿Entra con 30°?', 'Eproyecta penal: 11 m ha travesaño 2,44 m-pe. ¿Oike piko 30° reheve?'),
      L('En el simulador, pateá a 20 m/s con 30° y después con 16°.', 'Simulador-pe, epatea 20 m/s-pe 30° reheve ha upéi 16° reheve.'),
      L('Con 16°, resolvé en el pizarrón: primero el tiempo, después la altura.', '16° reheve, ejapo pizarrón-pe: tenonderã tiempo, upéi altura.'),
    ],
    papel: [
      L('Dibujá en el pizarrón el penal: 11 m hasta la línea y 2,44 m de alto.', 'Edibuja pizarrón-pe penal: 11 m línea peve ha 2,44 m yvate.'),
      L('En grupos, a 20 m/s y 16°: tiempo hasta la línea (0,57 s) y altura (1,55 m).', 'Grupo-hápe, 20 m/s ha 16°: tiempo línea peve (0,57 s) ha altura (1,55 m).'),
      L('Con 30° da 4,4 m: se va por arriba. Que expliquen por qué.', '30° reheve osẽ 4,4 m: ohasa yvate. Toexplika mba’érepa.'),
    ],
    casa: [
      L('Mandá el aviso al grupo con el penal: ¿entra o se va?', 'Emondo aviso grupo-pe penal reheve: ¿oike térã ohasa?'),
      L('En casa: calcular a qué altura llega a la línea a 20 m/s y 18°.', 'Óga-pe: tocalcula mba’e altura-pepa og̃uahẽ línea-pe 20 m/s ha 18° reheve.'),
      L('En clase: da 1,94 m, por debajo del travesaño. ¿Y con viento o arquero?', 'Clase-pe: osẽ 1,94 m, travesaño guýpe. ¿Ha yvytu térã arquero reheve?'),
    ],
  },

  newton: {
    respuesta: L('Mucho menos que levantarla. Con 40 kg y 10° sin roce, unos 68 N en vez de 392 N.',
      'Sa’ive hetaiterei rehupi’ỹ rangue. 40 kg ha 10° roce’ỹre, 68 N rupi, ndaha’éi 392 N.'),
    formulas: ['F = m · g · (sen θ + μ · cos θ)', 'F_{neta} = m · a'],
    proyector: [
      L('Proyectá la carretilla: ¿levantarla o empujarla por la rampa?', 'Eproyecta carretilla: ¿rehupíta térã remuñáta rampa rupi?'),
      L('En el simulador, cambiá a 40 kg, rampa de 10° y roce 0. Empujá con 70 N: sube.', 'Simulador-pe, emoambue: 40 kg, rampa 10° ha roce 0. Emuña 70 N reheve: ojupi.'),
      L('Poné roce 0,1: ahora hacen falta unos 107 N. ¿Por qué más?', 'Emoĩ roce 0,1: ko’ág̃a oikotevẽ 107 N rupi. ¿Mba’érepa hetave?'),
    ],
    papel: [
      L('Armá una rampa con una tabla y libros, y atá un estuche con una gomita.', 'Ejapo peteĩ rampa tabla ha aranduka ndive, ha eñapytĩ estuche peteĩ gomita-pe.'),
      L('Tirá por la rampa: con más pendiente, la gomita se estira más.', 'Ehala rampa rupi: oñembo’yvéramo, gomita oñembotuichave.'),
      L('En el pizarrón, partan el peso en m·g·sen θ y m·g·cos θ.', 'Pizarrón-pe, pemboja’o peso: m·g·sen θ ha m·g·cos θ.'),
    ],
    casa: [
      L('Mandá el aviso al grupo: la carretilla, ¿a mano o por la rampa?', 'Emondo aviso grupo-pe: carretilla, ¿po-pe térã rampa rupi?'),
      L('En casa: calcular la fuerza para 40 kg en una rampa de 10° sin roce.', 'Óga-pe: tocalcula fuerza 40 kg-pe g̃uarã rampa 10°-pe roce’ỹre.'),
      L('En clase: con μ = 0,1 son unos 107 N. ¿Por qué hace falta más?', 'Clase-pe: μ = 0,1 reheve 107 N rupi. ¿Mba’érepa oikotevẽve?'),
    ],
  },

  'fuerzas-paralelas': {
    respuesta: L('Quien está más cerca de la bolsa sostiene más: a 0,5 m, 147 N; a 1,5 m, 49 N. Suman 196 N.',
      'Hi’aguĩvéva vosá-gui ogueraha hetave: 0,5 m-pe 147 N, 1,5 m-pe 49 N. Oñondive 196 N.'),
    formulas: ['F_{1} + F_{2} = P', 'F_{1} = P · d_{2} / L'],
    proyector: [
      L('Proyectá la pregunta y que voten: ¿quién sostiene más?', 'Eproyecta porandu ha tovota: ¿mávapa ogueraha hetave?'),
      L('El simulador arranca con la bolsa a 0,5 m de la izquierda. Miren las fuerzas: 147 N y 49 N.', 'Simulador oñepyrũ vosa 0,5 m-pe izquierda-gui. Pehecha umi fuerza: 147 N ha 49 N.'),
      L('Antes de correrla al medio del palo, que digan cuánto haría cada persona (98 N).', 'Emongue mboyve vosa yvyra mbytépe, toje’e mboýpa ojapóta peteĩteĩ (98 N).'),
    ],
    papel: [
      L('Dos sostienen un palo de escoba con una mochila colgada en el medio.', 'Mokõi temimbo’e togueraha peteĩ typycha yvyra, mochila osãingóva mbytépe.'),
      L('Corran la mochila hacia uno: ¿quién siente más peso?', 'Pemongue mochila peteĩ gotyo: ¿mávapa oñandu ipohyive?'),
      L('En el pizarrón: F1 + F2 = peso. Prueben con 196 N a 0,5 m de uno.', 'Pizarrón-pe: F1 + F2 = peso. Peha’ã 196 N 0,5 m-pe peteĩgui.'),
    ],
    casa: [
      L('Mandá el aviso: dos llevan una bolsa, ¿quién sostiene más?', 'Emondo aviso: mokõi ogueraha peteĩ vosa, ¿mávapa hetave?'),
      L('En casa: llevar una bolsa entre dos con un palo y moverla de lugar.', 'Óga-pe: togueraha mokõi peteĩ vosa yvýre ha tomongue vosa.'),
      L('En clase: ¿dónde colgarla para que uno haga el doble que el otro?', 'Clase-pe: ¿moõpa ñamosaingóta peteĩ tojapo mokõi veces ambuégui?'),
    ],
  },

  momento: {
    respuesta: L('Quien pesa más se sienta más cerca del apoyo: hay equilibrio cuando F1 · d1 = F2 · d2.',
      'Ipohýivéva oguapy hi’aguĩve apoyo-gui: oĩ equilibrio F1 · d1 = F2 · d2 ramo.'),
    formulas: ['M = F · d', 'F_{1} · d_{1} = F_{2} · d_{2}'],
    proyector: [
      L('Proyectá el subibaja: 30 kg de un lado y 45 kg del otro. ¿Dónde se sienta cada uno?', 'Eproyecta subibaja: 30 kg peteĩ lado ha 45 kg ambue. ¿Moõpa oguapy peteĩteĩ?'),
      L('En el simulador arrancan los dos a 1,5 m. Soltá la tabla: ¿quién baja?', 'Simulador-pe oñepyrũ mokõive 1,5 m-pe. Eheja tabla: ¿mávapa oguejy?'),
      L('Calculen F · d de cada lado: 441 y 662 N·m. Cierren con la llave: más larga, más momento.', 'Pecalcula F · d káda lado: 441 ha 662 N·m. Pemboty llave reheve: ipukuvéramo, momento tuichave.'),
    ],
    papel: [
      L('Apoyá una regla sobre un lápiz: ese es tu subibaja.', 'Emoĩ peteĩ regla lápiz ári: upéva nde subibaja.'),
      L('Una moneda de un lado y dos del otro: ¿dónde van para equilibrar?', 'Peteĩ moneda peteĩ lado-pe ha mokõi ambuépe: ¿moõpa oho equilibrio-pe g̃uarã?'),
      L('En el pizarrón: F1 · d1 = F2 · d2, con las distancias que midieron.', 'Pizarrón-pe: F1 · d1 = F2 · d2, umi distancia pemedíva reheve.'),
    ],
    casa: [
      L('Mandá el aviso al grupo con la pregunta del subibaja.', 'Emondo aviso grupo-pe subibaja porandu reheve.'),
      L('En casa: empujar una puerta cerca de la bisagra y lejos. ¿Dónde cuesta más?', 'Óga-pe: tomuña okẽ bisagra ypýpe ha mombyry. ¿Moõpa hasyve?'),
      L('En clase: ¿por qué una llave larga afloja mejor una tuerca?', 'Clase-pe: ¿mba’érepa llave puku oipe’a porãve tuerca?'),
    ],
  },

  trabajo: {
    respuesta: L('Con 50 N por 10 m: a favor +500 J (ayuda), en contra −500 J (se opone), a 90° 0 J (no hace trabajo).',
      '50 N, 10 m: tenonde gotyo +500 J (oipytyvõ), contra −500 J (ombotove), 90° 0 J (ndojapói trabajo).'),
    formulas: ['W = F · d · cos θ', 'W_{total} = W_{1} + W_{2}'],
    proyector: [
      L('Proyectá el auto que se quedó: ¿qué fuerza ayuda y cuál frena?', 'Eproyecta auto opytava’ekue: ¿mba’e fuerzapa oipytyvõ ha máva ombopyta?'),
      L('En el simulador (50 N, 10 m), probá la fuerza a 0°, 90° y 180° del avance.', 'Simulador-pe (50 N, 10 m), eha’ã fuerza 0°, 90° ha 180°-pe.'),
      L('Volvé a 0°, poné 40 N de rozamiento y que saquen el total: 500 − 400 = 100 J.', 'Ejevy 0°-pe, emoĩ 40 N rozamiento ha toguenohẽ total: 500 − 400 = 100 J.'),
    ],
    papel: [
      L('Empujen un banco por el aula y dibujen las fuerzas en el pizarrón.', 'Pemuña peteĩ banco aula-pe ha pedibuja umi fuerza pizarrón-pe.'),
      L('Por cada fuerza, que digan: ¿ayuda, frena o no hace trabajo?', 'Káda fuerza rehe, toje’e: ¿oipytyvõ, ombopyta térã ndojapói trabajo?'),
      L('Cierren con W = F · d · cos θ: 300 N por 10 m son 3000 J.', 'Pemboty W = F · d · cos θ: 300 N 10 m-pe ha’e 3000 J.'),
    ],
    casa: [
      L('Mandá el aviso al grupo con el auto que empujan.', 'Emondo aviso grupo-pe auto oñemuñáva reheve.'),
      L('En casa: anotar una fuerza que ayude, una que frene y una sin trabajo.', 'Óga-pe: tohai peteĩ fuerza oipytyvõva, peteĩ ombopytáva ha peteĩ trabajo’ỹva.'),
      L('En clase: ¿sostener una bolsa quieta es hacer trabajo?', 'Clase-pe: ¿jaguereko peteĩ vosa ñamýi’ỹre ha’e piko trabajo?'),
    ],
  },

  potencia: {
    respuesta: L('La que sale de P = m·g·h / t. Para 600 L a 8 m en 4 minutos: unos 196 W útiles.',
      'P = m·g·h / t-gui osẽva. 600 L 8 m-pe 4 minuto-pe: 196 W rupi.'),
    formulas: ['P_{útil} = m · g · h / t', 'η = P_{útil} / P_{motor}'],
    proyector: [
      L('Proyectá la bomba: una tarda 4 minutos y otra 8. ¿Cuál pide más potencia?', 'Eproyecta bomba: peteĩ oipuru 4 minuto ha ambue 8. ¿Mávapa oikotevẽ potencia tuichave?'),
      L('En el simulador, poné 600 L y 8 m; probá 4 minutos y después 8.', 'Simulador-pe, emoĩ 600 L ha 8 m; eha’ã 4 minuto ha upéi 8.'),
      L('Con 4 minutos son 196 W útiles; con 8, la mitad. El motor consume más.', '4 minuto reheve 196 W útil; 8 reheve, mbyte. Motor oipuru hetave.'),
    ],
    papel: [
      L('En el pizarrón: un tanque de 600 L (600 kg de agua) a 8 m.', 'Pizarrón-pe: peteĩ tanque 600 L (600 kg y) 8 m yvate.'),
      L('Calculen el trabajo (47 040 J) y la potencia en 4 minutos (196 W).', 'Pecalcula trabajo (47 040 J) ha potencia 4 minuto-pe (196 W).'),
      L('Con 50 % de rendimiento el motor consume 392 W. ¿A dónde va el resto?', '50 % rendimiento reheve motor oipuru 392 W. ¿Moõpa oho pe resto?'),
    ],
    casa: [
      L('Mandá el aviso al grupo con la pregunta de la bomba.', 'Emondo aviso grupo-pe bomba porandu reheve.'),
      L('En casa: leer en la etiqueta de un aparato cuántos watts usa (sin abrirlo).', 'Óga-pe: tolee peteĩ aparato etiqueta-pe mboy watt-pa oipuru (oipe’a’ỹre).'),
      L('En clase: ¿cuál usa más energía por segundo?', 'Clase-pe: ¿mávapa oipuru energía hetave káda segundo?'),
    ],
  },

  energia: {
    respuesta: L('De la altura: la energía potencial pasa a cinética. Desde 5 m sin roce: 9,9 m/s. Con roce, menos.',
      'Altura-gui: energía potencial oiko cinética-ramo. 5 m-gui roce’ỹre: 9,9 m/s. Roce reheve, sa’ive.'),
    formulas: ['E_{p} = m · g · h', 'v = √(2 · g · h)'],
    proyector: [
      L('Proyectá la loma: ¿de dónde sale la velocidad al bajar?', 'Eproyecta loma: ¿moõguipa osẽ velocidad reguejy jave?'),
      L('El simulador arranca con una loma de 5 m sin roce: miren la velocidad abajo (9,9 m/s).', 'Simulador oñepyrũ loma 5 m roce’ỹre: pehecha velocidad iguýpe (9,9 m/s).'),
      L('Subila a 8 m (12,5 m/s) y después poné roce: llega más despacio.', 'Ehupi 8 m-pe (12,5 m/s) ha upéi emoĩ roce: og̃uahẽ mbeguéve.'),
    ],
    papel: [
      L('Armá una canaleta de cartón y soltá una bolita desde dos alturas.', 'Ejapo peteĩ canaleta cartón-gui ha eheja ho’a peteĩ bolita mokõi altura-gui.'),
      L('¿Desde cuál llega más rápido? Anoten qué energía tenía arriba.', '¿Mávagui og̃uahẽ pya’eve? Pehai mba’e energía-pa oguereko yvate.'),
      L('En el pizarrón, sin roce: m·g·h = ½·m·v². La masa se cancela.', 'Pizarrón-pe, roce’ỹre: m·g·h = ½·m·v². Masa oñembogue.'),
    ],
    casa: [
      L('Mandá el aviso al grupo con la pregunta de la loma.', 'Emondo aviso grupo-pe loma porandu reheve.'),
      L('En casa: calcular la velocidad abajo de una loma de 5 m sin roce.', 'Óga-pe: tocalcula velocidad peteĩ loma 5 m iguýpe roce’ỹre.'),
      L('En clase: en bici de verdad se llega más lento. ¿A dónde fue la energía?', 'Clase-pe: bici añetépe ñag̃uahẽ mbeguéve. ¿Moõpa oho energía?'),
    ],
  },

  pascal: {
    respuesta: L('La presión llega igual a todo el líquido: con 20 veces más área, 490 N sostienen 9800 N.',
      'Presión og̃uahẽ peteĩcha líquido tuichakue javeve: área 20 veces hetave, 490 N ojoko 9800 N.'),
    formulas: ['F_{1} / A_{1} = F_{2} / A_{2}', 'd_{1} · A_{1} = d_{2} · A_{2}'],
    proyector: [
      L('Proyectá el gato: ¿cómo levanta un auto con tan poca fuerza?', 'Eproyecta gato: ¿mba’éichapa omopu’ã auto sa’i fuerza-pe?'),
      L('El simulador arranca con un auto de 1000 kg y pistones de 5 y 100 cm²: alcanza con 490 N.', 'Simulador oñepyrũ auto 1000 kg ha pistón 5 ha 100 cm² reheve: 490 N-nte oikotevẽ.'),
      L('Para subirlo 5 cm (se ve en «Más opciones»), el chico recorre 100 cm: 20 veces más.', 'Ojupi hag̃ua 5 cm («Hetave opción»-pe ojehecha), michĩ oguata 100 cm: 20 veces hetave.'),
    ],
    papel: [
      L('Uní dos jeringas sin aguja, chica y grande, con una manguerita llena de agua.', 'Embojoaju mokõi jeringa aguja’ỹre, michĩ ha guasu, manguerita henyhẽva y-gui.'),
      L('Empujen una y después la otra: ¿cuál cuesta más? ¿Cuál se mueve más?', 'Pemuña peteĩ ha upéi ambue: ¿mávapa hasyve? ¿Mávapa omýive?'),
      L('En el pizarrón: P = F / A en los dos. 25 veces más área, 25 veces más fuerza.', 'Pizarrón-pe: P = F / A mokõivévape. Área 25 veces, fuerza 25 veces.'),
    ],
    casa: [
      L('Mandá el aviso al grupo con la pregunta del gato.', 'Emondo aviso grupo-pe gato porandu reheve.'),
      L('En casa: preguntar qué cosas del barrio hacen fuerza con un líquido.', 'Óga-pe: toporandu mba’e mba’épa barrio-pe ojapo fuerza líquido reheve.'),
      L('En clase: ¿el gato regala energía? Comparen 196 N × 0,5 m y 4900 N × 0,02 m.', 'Clase-pe: ¿gato ome’ẽ piko energía gratis? Pembojoja 196 N × 0,5 m ha 4900 N × 0,02 m.'),
    ],
  },
};

export const planDe = id => PLANES[id] ?? null;
