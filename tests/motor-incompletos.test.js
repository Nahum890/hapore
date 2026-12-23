// Enunciados a los que les falta un dato. El tutor no puede dar un número: tiene que
// pedir justo lo que falta, y con la respuesta del alumno llegar al resultado.
// [enunciado, lo que tiene que pedir, respuesta del alumno, resultado (hecho a mano)]
import { caso } from './charla.js';

const INCOMPLETOS = [
  /* -- Antes daba un número sin tener el dato -- */
  ['Desde el borde de un pozo se lanza hacia arriba una piedra a 20 m/s y al bajar cae dentro del pozo. ¿Cuánto tarda en llegar al fondo?', /falta: la profundidad/, '25 m', /5,08 s/],
  ['Se lanza una piedra a 25 m/s. ¿Cuál es su rapidez a los 2 s?', /hacia arriba, hacia abajo o con un ángulo/, 'hacia arriba', /5,4 m\/s/],
  ['Un chico revolea una honda con un cordel de 70 cm. ¿Con qué velocidad sale la piedra cuando la suelta?', /cada cuánto da una vuelta/, '3 vueltas por segundo', /13,19 m\/s/],
  ['En una cinchada, un equipo tira de la soga con 1200 N y el otro tira en sentido contrario. ¿Cuánto vale la fuerza resultante?', /falta: la fuerza del otro/, '1150 N', /50 N/],
  ['Se arrastra un cajón de 10 kg tirando con 50 N de una cuerda inclinada. El coeficiente de rozamiento es 0,2. ¿Cuál es la aceleración?', /falta: el ángulo/, '37°', /2,63 m\/s²/],
  ['Una persona empuja por el suelo un cajón de 30 kg con una fuerza de 100 N inclinada hacia abajo. Con coeficiente de rozamiento 0,1, ¿qué aceleración tiene?', /falta: el ángulo/, '37°', /1,48 m\/s²/],
  ['Un puente de 8 m de largo y 200 kg está apoyado en dos pilares, uno en cada punta. Un hombre está parado en el medio. ¿Qué fuerza soporta cada pilar?', /falta: cuánto pesa/, '80 kg', /1 372 N/],
  ['Se empuja el borde de una puerta de 90 cm de ancho con 30 N en dirección inclinada. ¿Cuál es el momento respecto de las bisagras?', /falta: el ángulo/, '60°', /23,38 N·m/],
  ['Una valija se arrastra 20 m tirando de una correa inclinada con 40 N. ¿Qué trabajo hace esa fuerza?', /falta: el ángulo/, '60°', /400 J/],
  ['¿Qué trabajo hay que hacer para que un auto de 1000 kg pase a 20 m/s?', /con qué velocidad empieza/, '10 m/s', /150 000 J/],
  ['¿Qué trabajo hay que hacer para que un auto de 1000 kg llegue a 20 m/s?', /con qué velocidad empieza/, 'parte del reposo', /200 000 J/],
  ['Por una rampa sin rozamiento de 10 m de largo se sube a velocidad constante un cajón de 40 kg. ¿Qué trabajo hace quien empuja?', /falta: la altura/, '2 m', /784 J/],
  ['Un pájaro de 200 g vuela a 10 m/s. ¿Cuál es su energía mecánica total respecto del suelo?', /falta: la altura/, '30 m', /68,8 J/],
  ['Un carrito parte del reposo en una montaña rusa sin rozamiento. ¿Con qué velocidad pasa por la cima de una loma de 8 m de altura?', /falta: la altura desde donde/, '18 m', /v = 14 m\/s/],
  ['Un carrito parte del reposo a 18 m de altura en una montaña rusa sin rozamiento. ¿Con qué velocidad pasa por la cima de una loma?', /falta: la altura de/, '8 m', /v = 14 m\/s/],
  ['Si acelerás la moto a 15 m/s en 4 s, ¿cuánto vale la aceleración?', /con qué velocidad empieza/, '5 m/s', /a = 2,5 m\/s²/],
  ['Un motor consume 5 kW. ¿Cuánto trabajo útil realiza en 1 minuto?', /falta: el rendimiento/, '80 %', /240 000 J/],

  /* -- Contestaba con una ficha que no venía al caso -- */
  ['¿Cuál es la mayor fuerza horizontal que se le puede aplicar a un cajón sin que se mueva, si el coeficiente de rozamiento estático es 0,6?', /falta: la masa/, '40 kg', /235,2 N/],
  ['Un bloque baja por un plano inclinado con coeficiente de rozamiento 0,5. ¿Cuál es su aceleración?', /falta: el ángulo/, '37°', /1,98 m\/s²/],
  ['¿Cuál es la presión del agua en el fondo de una piscina? La densidad del agua es 1000 kg/m³.', /falta: la profundidad/, '5 m', /49 000 Pa/],

  /* -- Pedía otra cosa -- */
  ['Un tren de 120 m de largo va a 54 km/h. ¿Cuánto tarda en pasar completamente un puente?', /falta: el largo del puente\./, '180 m', /t = 20 s/],
  ['Un tren de 200 m de largo cruza completamente un puente a 72 km/h. ¿Qué longitud tiene el puente?', /falta: el tiempo/, '30 s', /400 m/],
  ['Un señor empuja una carretilla con una fuerza horizontal a lo largo de 15 m. ¿Cuánto trabajo hace?', /falta: la fuerza/, '120 N', /1 800 J/],
  ['Un trineo parte del reposo y baja 20 m por una pendiente sin rozamiento. ¿Cuánto tarda?', /falta: el ángulo/, '30°', /2,86 s/],
  ['Un auto de 1000 kg que va a 72 km/h frena y se detiene. ¿Qué módulo tiene la fuerza de frenado?', /distancia/, '40 m', /5 000 N/],
  ['¿Cuánto pesa en la Luna, donde g = 1,62 m/s², un astronauta?', /falta: la masa/, '90 kg', /145,8 N/],
  ['Una bolita rueda sobre una mesa y sale horizontalmente desde 80 cm de altura. ¿A qué distancia horizontal del borde toca el suelo?', /falta: la velocidad con que sale/, '3 m/s', /1,21 m/],
  ['Una bolita rueda sobre una mesa y sale horizontalmente a 3 m/s. ¿A qué distancia horizontal del borde toca el suelo?', /falta: la altura/, '80 cm', /1,21 m/],
  ['Un ascensor va subiendo y frena con una desaceleración de 1 m/s². ¿Cuál es la tensión del cable?', /falta: la masa/, '800 kg', /7 040 N/],
  ['Un cajón de 25 kg se desliza 6 m por un suelo con rozamiento. ¿Qué trabajo realiza la fuerza de rozamiento?', /coeficiente/, '0,4', /−588 J/],
  ['En una frenada, un auto desacelera a 8 m/s² hasta quedar quieto. ¿A cuántos km/h iba?', /falta uno de estos datos: el tiempo o la distancia/, '25 m', /72 km\/h/],
  ['Un karting acelera a 3 m/s² durante 4 s. ¿Qué velocidad tenía antes de empezar a acelerar?', /la velocidad final/, '20 m/s', /8 m\/s/],
  ['Una pelota sale a 12 m/s formando un ángulo con la horizontal. ¿Cuáles son sus coordenadas a los 0,5 s?', /falta: el ángulo/, '30°', /5,2 m[^]*1,7[78] m/],
  ['Un proyectil lanzado a 45° cae al mismo nivel. ¿Qué altura máxima alcanzó?', /uno de estos datos: la velocidad con que sale, el alcance o/, '80 m', /20 m/],

  /* -- Pedía bien y no entendía la respuesta -- */
  ['Un nene en el borde de una calesita da una vuelta cada 4 s. ¿Cuál es su velocidad tangencial?', /falta: el radio/, '2 m', /3,14 m\/s/],
  ['Una rueda gira a 4 vueltas por segundo. ¿Cuál es la velocidad tangencial de un punto de su borde?', /falta: el radio/, '0,5 m', /12,57 m\/s/],
  ['Una rueda gira a 4 vueltas por segundo. ¿Cuál es la velocidad tangencial de un punto de su borde?', /falta: el radio/, 'el diámetro es 1 m', /12,57 m\/s/],
  ['La calesita de la plaza da 6 vueltas. ¿Cuál es su período?', /falta: /, '30 segundos', /T = 5 s/],
  ['La calesita de la plaza gira durante 30 segundos. ¿Cuál es su período?', /falta: /, '6 vueltas', /T = 5 s/],
  ['Un resorte de constante 400 N/m está comprimido. ¿Cuánta energía elástica almacena?', /falta: cuánto se/, '15 cm', /4,5 J/],
  ['Un resorte está comprimido 15 cm. ¿Cuánta energía elástica almacena?', /falta: la constante/, '400 N/m', /4,5 J/],
  ['A una resistencia se le aplican 6 V. ¿Qué corriente circula por ella?', /falta: la resistencia/, '12 ohm', /0,5 A/],
  ['Para mover un cuerpo se realizó un trabajo de 900 J. ¿Qué fuerza, en la dirección del movimiento, se aplicó?', /falta: la distancia/, '12 m', /75 N/],
  ['Una fuerza realiza un trabajo de 1400 J en la dirección del movimiento. ¿Cuántos metros se desplazó el cuerpo?', /falta: la fuerza/, '35 N', /40 m/],
  ['En una prensa hidráulica se hace una fuerza de 100 N en el émbolo chico, de 5 cm² de área. ¿Qué fuerza se obtiene en el grande?', /falta: el área del/, '200 cm²', /4 000 N/],
  ['En una prensa hidráulica el émbolo chico tiene 5 cm² de área y el grande 200 cm². ¿Qué fuerza se obtiene en el grande?', /falta: la fuerza en el/, '100 N', /4 000 N/],
  ['¿Cuánto calor hay que darle a 2 kg de agua para calentarla a 80 °C?', /falta: la temperatura inicial\./, '20 °C', /502 320 J/],
  ['Una onda tiene una frecuencia de 50 Hz. ¿Con qué velocidad se propaga?', /falta: la longitud de onda/, '4 m', /200 m\/s/],
  ['¿Qué fuerza perpendicular hay que hacer en la punta de una llave de 20 cm para apretar un tornillo?', /falta: el momento/, '30 N·m', /150 N/],
  ['Un ascensor sube a velocidad constante y su motor desarrolla 9,8 kW de potencia útil. ¿Cuál es la masa total que está levantando?', /falta: la velocidad/, '2 m/s', /500 kg/],
  ['Un motor levanta un bulto de 200 kg a velocidad constante. ¿Qué potencia desarrolla?', /velocidad/, '0,5 m/s', /980 W/],
];
for (const [problema, pide, dato, sale] of INCOMPLETOS) {
  caso([problema], pide, /Resultado/);
  caso([problema, dato], sale, /todavía no me alcanza/);
}

// Lo que no hace falta no se pide, y lo que se supone se dice.
const COMPLETOS = [
  ['Una roca pesa 16,2 N en la Luna. ¿Cuál es su masa y cuánto pesaría en la Tierra?', /98 N[^]*10 kg|10 kg[^]*98 N/],
  ['En la Luna, una piedra pesa 32,4 N. ¿Cuánto pesa en la Tierra?', /196 N/],
  ['¿Cuánto pesa en la Tierra una roca que en Marte pesa 37,1 N?', /98 N/],
  ['Un perro pesa 147 N en la Tierra. ¿Cuál será su masa en Marte?', /m = 15 kg/],
  ['Un astronauta pesa 588 N en la Tierra. ¿Cuál es su masa en la Luna?', /m = 60 kg/],
  ['Un astronauta pesa 97,2 N en la Luna. ¿Qué masa tiene?', /m = 60 kg/],
  ['Una persona pesa 686 N en la Tierra. ¿Cuánto pesa en la Luna?', /113,4 N/],
  ['¿Qué trabajo hay que hacer para que un auto de 1000 kg que está parado llegue a 20 m/s?', /W = 200 000 J/],
  ['¿Qué trabajo hacen los frenos para que un auto de 1000 kg que va a 20 m/s se detenga?', /W = −200 000 J/],
  ['Una viga de 6 m está apoyada en sus extremos A y B. Una persona de 700 N se para a 2 m del extremo A. Calculá las reacciones.', /466,67 N[^]*233,33 N[^]*peso de la viga/],
  ['Un móvil con MRU se mueve a 4 m/s. ¿En qué posición está a los 12 s?', /48 m[^]*desde el origen/],
  ['Un pájaro de 200 g vuela a 10 m/s a 30 m de altura. ¿Cuál es su energía mecánica total respecto del suelo?', /68,8 J/],
  ['Un auto de 1000 kg va a 20 m/s por una ruta horizontal. ¿Cuál es su energía mecánica respecto del suelo?', /200 000 J/],
];
for (const [problema, sale] of COMPLETOS) caso([problema], sale, /me falta/);
