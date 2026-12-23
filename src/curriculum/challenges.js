// Un reto optativo por contenido. El simulador manda la lectura `metric`
// (unidades SI) y se cumple si |lectura − target| <= tolerance.
// En cada comentario «Se cumple con» van valores redondos que lo resuelven
// (g = 9,8 m/s², sin aire): los controles del simulador tienen que llegar ahí.
// `given` son los datos que fija el enunciado (con los nombres de la lectura): si
// se cambia uno, el reto no se da por cumplido y se avisa cuáles van (`data`).
// `near` se muestra cuando está cerca; `how` explica el camino.
// Ningún reto queda cumplido con los valores con que arranca el simulador: si
// cambian esos valores iniciales, hay que volver a mirarlo.
// Jopara: borrador, como el resto de la app.

const L = (es, gn) => ({ es, gn });

export const CHALLENGES = {
  // Se cumple con: distancia 75 m y v = 15 m/s → t = 5 s.
  mru: {
    text: L('La parada está a 75 m. ¿A qué velocidad tiene que ir el colectivo para llegar en 5 segundos justos?', 'Parada oĩ 75 m-pe. ¿Mba’e velocidad-pe ohova’erã colectivo og̃uahẽ hag̃ua 5 segundo justo-pe?'),
    metric: 'tiempoLlegada', target: 5, tolerance: 0.1, unit: 's',
    given: { distancia: 75 }, data: L('la parada a 75 m', 'parada 75 m-pe'),
    near: L('¡Casi! Ajustá un poquito la velocidad.', '¡Haimete! Emoambue michĩmi velocidad.'),
    success: L('¡Eso! Con 15 m/s hace los 75 m en 5 s justos.', '¡Iporã! 15 m/s reheve oguata 75 m 5 s-pe.'),
    how: L('Despejá la velocidad: v = d / t = 75 / 5 = 15 m/s.', 'Ehekýi velocidad: v = d / t = 75 / 5 = 15 m/s.'),
  },

  // Se cumple con: v0 = 20 m/s y frenado 5 m/s² (a = −5) → d = 40 m.
  mruv: {
    text: L('Una moto va a 20 m/s. Elegí el frenado para que se detenga justo en 40 m.', 'Peteĩ moto oho 20 m/s-pe. Eiporavo freno opyta hag̃ua 40 m justo-pe.'),
    metric: 'distanciaFrenado', target: 40, tolerance: 1, unit: 'm',
    given: { velocidadInicial: 20 }, data: L('la moto a 20 m/s', 'moto 20 m/s-pe'),
    near: L('¡Casi! Probá cambiar un poco la aceleración de frenado.', '¡Haimete! Emoambue michĩmi aceleración freno-pegua.'),
    success: L('¡Eso! Frenando a 5 m/s² recorre 40 m antes de parar.', '¡Iporã! 5 m/s² reheve ofrena ha oguata 40 m opyta mboyve.'),
    how: L('Al frenar, d = v0² / (2 · a). Con 20 m/s y 40 m: a = 400 / 80 = 5 m/s².', 'Ofrena jave, d = v0² / (2 · a). 20 m/s ha 40 m reheve: a = 400 / 80 = 5 m/s².'),
  },

  // Se cumple con: h = 20 m → t = 2,02 s (con h = 19,6 m sale justo 2 s).
  'caida-libre': {
    text: L('Elegí desde qué altura se suelta el mango para que tarde 2 segundos en llegar al piso (sin aire).', 'Eiporavo mba’e altura-guipa ojeheja mango og̃uahẽ hag̃ua yvýpe 2 segundo-pe (aire’ỹre).'),
    metric: 'tiempoCaida', target: 2, tolerance: 0.05, unit: 's',
    given: { velocidadInicial: 0, aire: 0, gravedad: 9.8 }, data: L('soltar el mango sin tirarlo, sin aire y en la Tierra', 'mango ojeheja ho’a, aire’ỹre ha Yvýpe'),
    near: L('¡Casi! Subí o bajá un poco la altura.', '¡Haimete! Ehupi térã emboguejy michĩmi altura.'),
    success: L('¡Eso! Desde unos 20 m tarda 2 s.', '¡Iporã! 20 m rupi guive oipuru 2 s.'),
    how: L('h = ½ · g · t² = 4,9 · 2² = 19,6 m: unos 20 m.', 'h = ½ · g · t² = 4,9 · 2² = 19,6 m: 20 m rupi.'),
  },

  // Se cumple con: v0 = 20 m/s, desde el piso, θ = 45° → 40,8 m (42° a 48° también entran).
  'movimiento-parabolico': {
    text: L('Poné la rapidez en 20 m/s, salí desde el piso y hacé que la pelota llegue lo más lejos posible.', 'Emoĩ rapidez 20 m/s-pe, esẽ yvy guive ha ejapo pelota og̃uahẽ mombyryvéva.'),
    metric: 'alcance', target: 40.8, tolerance: 0.3, unit: 'm',
    given: { velocidad: 20, altura: 0, gravedad: 9.8 }, data: L('20 m/s, desde el piso y en la Tierra', '20 m/s, yvy guive ha Yvýpe'),
    near: L('¡Casi! Mové un poco el ángulo y mirá hasta dónde llega.', '¡Haimete! Emomýi michĩmi ángulo ha ehecha mooite peve og̃uahẽ.'),
    success: L('¡Eso! Cerca de 45° la pelota llega lo más lejos: unos 40,8 m.', '¡Iporã! 45° aguĩ pelota og̃uahẽ mombyryvéva: 40,8 m rupi.'),
    how: L('R = v0² · sen(2θ) / g. Es máximo con sen(2θ) = 1, o sea θ = 45°.', 'R = v0² · sen(2θ) / g. Tuichavéva sen(2θ) = 1 jave, he’ise θ = 45°.'),
  },

  // Se cumple con: r = 2 m y T = 8 s → a = 1,23 m/s² (también r = 3 m y T = 10 s; r = 1,5 m y T = 7 s).
  'movimiento-circular': {
    text: L('La calesita arranca con 4,9 m/s² hacia el centro. Hacé que gire más suave: 1,2 m/s², la cuarta parte.', 'Calesita oñepyrũ 4,9 m/s² centro gotyo. Ejapo ojere mbegueve: 1,2 m/s², cuarto parte.'),
    metric: 'aceleracionCentripeta', target: 1.2, tolerance: 0.1, unit: 'm/s²',
    near: L('¡Casi! Cambiá un poco el período o el radio.', '¡Haimete! Emoambue michĩmi período térã radio.'),
    success: L('¡Eso! Ahora gira mucho más suave: unos 1,2 m/s² hacia el centro.', '¡Iporã! Ko’ág̃a ojere mbeguevéma: 1,2 m/s² rupi centro gotyo.'),
    how: L('a = v² / r, con v = 2π · r / T. Si la vuelta tarda el doble, la aceleración es la cuarta parte: con r = 2 m y T = 8 s, a ≈ 1,2 m/s².', 'a = v² / r, v = 2π · r / T reheve. Vuelta oipurúramo mokõi jey tiempo, aceleración ha’e cuarto parte: r = 2 m ha T = 8 s reheve, a ≈ 1,2 m/s².'),
  },

  // Se cumple con: v0 = 20 m/s y θ = 19° → y = 2,13 m (20° → 2,33 m; 22 m/s y 18° → 2,22 m).
  'parabolico-progresivo': {
    text: L('Hacé que la pelota del penal cruce la línea a 2,2 m de altura, justo debajo del travesaño.', 'Ejapo penal pelota ohasa hag̃ua línea 2,2 m yvate, travesaño guýpe voi.'),
    metric: 'alturaEnArco', target: 2.2, tolerance: 0.15, unit: 'm',
    near: L('¡Casi! Mové un grado el ángulo.', '¡Haimete! Emomýi peteĩ grado ángulo.'),
    success: L('¡Eso! Entra pegadita al travesaño.', '¡Iporã! Oike travesaño ypýpe.'),
    how: L('t = 11 / (v0 · cos θ) y después y = v0 · sen θ · t − ½ g · t². Con 20 m/s, probá cerca de 19°.', 't = 11 / (v0 · cos θ) ha upéi y = v0 · sen θ · t − ½ g · t². 20 m/s reheve, eprobá 19° aguĩ.'),
  },

  // La lectura es la fuerza con que se empuja, y solo llega si la carga sube pareja.
  // Se cumple con: 20 kg, 25°, μ = 0,1 y 101 N (también 40 kg, 9°, μ = 0,1 → 100 N; 20 kg, 30°, μ = 0 → 98 N).
  newton: {
    text: L('Armá una rampa donde, empujando con unos 100 N, la carga suba a velocidad constante.', 'Embosako’i rampa ha emyaña 100 N rupi: carga ojupiva’erã velocidad constante-pe.'),
    metric: 'fuerzaConstante', target: 100, tolerance: 5, unit: 'N',
    near: L('¡Casi! Ajustá un poco el ángulo o la masa.', '¡Haimete! Emoambue michĩmi ángulo térã masa.'),
    success: L('¡Eso! Con esa rampa alcanza con unos 100 N.', '¡Iporã! Upe rampa reheve 100 N rupi ohupyty.'),
    how: L('F = m · g · (sen θ + μ · cos θ). Con el roce que trae la rampa (μ = 0,1), 20 kg y 25° piden unos 101 N: empujá con esa fuerza.', 'F = m · g · (sen θ + μ · cos θ). Roce rampa reheve (μ = 0,1), 20 kg ha 25° oikotevẽ 101 N rupi: emyaña upe fuerza reheve.'),
  },

  // Se cumple con: carga de 20 kg (196 N) a tres cuartos del palo desde la izquierda (2 m: a 1,5 m; 1 m: a 0,75 m).
  'fuerzas-paralelas': {
    text: L('Poné la bolsa de 196 N de modo que quien está a la izquierda sostenga solo 49 N.', 'Emoĩ vosa 196 N izquierda-pe oĩva ogueraha hag̃ua 49 N mante.'),
    metric: 'apoyoIzquierdo', target: 49, tolerance: 3, unit: 'N',
    given: { peso: 196 }, data: L('una bolsa de 20 kg, que pesa 196 N', 'vosa 20 kg, ipeso 196 N'),
    near: L('¡Casi! Corré un poquito la bolsa.', '¡Haimete! Emyaña michĩmi vosa.'),
    success: L('¡Eso! Con la bolsa cerca de la derecha, la izquierda sostiene solo un cuarto del peso.', '¡Iporã! Vosa oĩ jave derecha ypýpe, izquierda-pe oĩva ogueraha peso cuarto parte mante.'),
    how: L('F izquierda = P · d derecha / L. Para que sea 49 de 196 (la cuarta parte), la bolsa va a tres cuartos del palo desde la izquierda.', 'F izquierda = P · d derecha / L. Osẽ hag̃ua 49 196-gui (cuarto parte), vosa oĩva’erã yvyra mbohapy cuarto-pe, izquierda guive.'),
  },

  // Se cumple con: 30 kg a 1,5 m de un lado y 45 kg a 1,0 m del otro (441 N·m cada uno).
  momento: {
    text: L('En el subibaja hay 30 kg a 1,5 m del apoyo. Sentá los 45 kg del otro lado de modo que quede equilibrado.', 'Subibaja-pe oĩ 30 kg apoyo-gui 1,5 m-pe. Emboguapy 45 kg ambue lado-pe oĩ hag̃ua equilibrio-pe.'),
    metric: 'equilibrio', target: 1, tolerance: 0, unit: '',
    given: [{ m1: 30, d1: 1.5, m2: 45 }, { m2: 30, d2: 1.5, m1: 45 }], data: L('30 kg a 1,5 m de un lado y 45 kg del otro', '30 kg 1,5 m-pe peteĩ lado-pe ha 45 kg ambuépe'),
    near: L('¡Casi! Mové un poquito a una de las dos personas.', '¡Haimete! Emomýi michĩmi peteĩva.'),
    success: L('¡Eso! Los dos momentos son iguales y la tabla queda horizontal.', '¡Iporã! Mokõi momento peteĩcha ha tabla opyta horizontal.'),
    how: L('Tiene que cumplirse F1 · d1 = F2 · d2. Con 30 kg a 1,5 m, los 45 kg van a 1 m.', 'Oikotevẽ F1 · d1 = F2 · d2. 30 kg 1,5 m-pe ramo, 45 kg oho 1 m-pe.'),
  },

  // Se cumple con: F = 40 N, d = 5 m, θ = 180° → −200 J (o F = 50 N, d = 8 m, θ = 120°).
  trabajo: {
    text: L('Hacé que la fuerza frene al carro con un trabajo de −200 J.', 'Ejapo fuerza ojoko carro trabajo −200 J reheve.'),
    metric: 'trabajo', target: -200, tolerance: 5, unit: 'J',
    near: L('¡Casi! Cambiá un poco la fuerza o la distancia.', '¡Haimete! Emoambue michĩmi fuerza térã distancia.'),
    success: L('¡Eso! Es trabajo resistente: la fuerza va contra el avance.', '¡Iporã! Ha’e trabajo resistente: fuerza oho movimiento rovái.'),
    how: L('W = F · d · cos θ. Para que sea negativo, θ tiene que ser mayor que 90°. Con 180°: 40 N · 5 m = −200 J.', 'W = F · d · cos θ. Negativo hag̃ua, θ tuichaveva’erã 90°-gui. 180° reheve: 40 N · 5 m = −200 J.'),
  },

  // Se cumple con: 1000 L, 10 m y 100 s → 980 W (o 2000 L, 10 m y 200 s).
  potencia: {
    text: L('Con 1000 L y el tanque a 10 m, elegí el tiempo para que la bomba entregue 980 W útiles.', '1000 L ha tanque 10 m yvate reheve, eiporavo tiempo bomba ome’ẽ hag̃ua 980 W útil.'),
    metric: 'potencia', target: 980, tolerance: 10, unit: 'W',
    given: { litros: 1000, altura: 10 }, data: L('1000 L y el tanque a 10 m', '1000 L ha tanque 10 m-pe'),
    near: L('¡Casi! Ajustá un poco el tiempo.', '¡Haimete! Emoambue michĩmi tiempo.'),
    success: L('¡Eso! Esa bomba entrega 980 W útiles.', '¡Iporã! Upe bomba ome’ẽ 980 W útil.'),
    how: L('P = m · g · h / t, así que t = m · g · h / P = 1000 · 9,8 · 10 / 980 = 100 s.', 'P = m · g · h / t, upévare t = m · g · h / P = 1000 · 9,8 · 10 / 980 = 100 s.'),
  },

  // Se cumple con: h = 2,5 m, sin rozamiento → v = 7 m/s.
  energia: {
    text: L('Elegí la altura de la loma para llegar abajo a 7 m/s, sin rozamiento.', 'Eiporavo loma altura reg̃uahẽ hag̃ua yvýpe 7 m/s-pe, rozamiento’ỹre.'),
    metric: 'velocidadAbajo', target: 7, tolerance: 0.1, unit: 'm/s',
    given: { rozamiento: 0 }, data: L('la loma sin rozamiento', 'loma rozamiento’ỹre'),
    near: L('¡Casi! Cambiá un poco la altura.', '¡Haimete! Emoambue michĩmi altura.'),
    success: L('¡Eso! Con 2,5 m de altura llegás a 7 m/s.', '¡Iporã! 2,5 m yvate guive reg̃uahẽ 7 m/s-pe.'),
    how: L('v = √(2 · g · h). Para v = 7 m/s: h = 49 / 19,6 = 2,5 m.', 'v = √(2 · g · h). v = 7 m/s-pe: h = 49 / 19,6 = 2,5 m.'),
  },

  // Se cumple con: carga 4900 N y área grande 25 veces la chica (p. ej. 4 cm² y 100 cm²) → 196 N.
  pascal: {
    text: L('Para sostener una carga de 4900 N, hacé que alcance con empujar 196 N en el pistón chico.', 'Rejoko hag̃ua carga 4900 N, ejapo ohupyty hag̃ua ñamyaña 196 N pistón michĩ-pe.'),
    metric: 'fuerzaEntrada', target: 196, tolerance: 5, unit: 'N',
    given: { fuerzaSalida: 4900 }, data: L('una carga de 500 kg, que pesa 4900 N', 'carga 500 kg, ipeso 4900 N'),
    near: L('¡Casi! Ajustá un poco el área de un pistón.', '¡Haimete! Emoambue michĩmi pistón área.'),
    success: L('¡Eso! Con un área 25 veces mayor, 196 N sostienen 4900 N.', '¡Iporã! Área 25 veces tuichavéva reheve, 196 N ojoko 4900 N.'),
    how: L('F1 = F2 · A1 / A2. Para que sea 196 N, el pistón grande necesita 4900 / 196 = 25 veces el área del chico.', 'F1 = F2 · A1 / A2. Osẽ hag̃ua 196 N, pistón tuicha oguerekova’erã 4900 / 196 = 25 veces michĩ área.'),
  },
};
