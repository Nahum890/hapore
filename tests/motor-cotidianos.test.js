// Problemas de clase escritos después de corregir el bot, sin mirar el código: los
// que salen en cualquier prueba. La primera vez falló 2 de 45. Puede callarse en
// los que todavía no sabe, pero no puede dar otro número.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respuestaDelMotor } from '../src/ai/motor/bot.js';
import { unidadPorNombre } from '../src/ai/motor/index.js';

// [enunciado, valor en unidades del SI (o los que valgan), o null si no corresponde un número]
const CASOS = [
  ['Una canoa baja por un arroyo a velocidad constante. A las 7:15 pasa por el puente y a las 7:40 llega al muelle, que está a 4,5 km. ¿A qué velocidad va, en m/s?', [3]],
  ['Dos amigos salen de la misma esquina: uno camina 60 m hacia el norte y el otro 80 m hacia el oeste. ¿A qué distancia quedan uno del otro?', [100]],
  ['Un micro frena desde 54 km/h y se detiene después de recorrer 45 m. ¿Cuánto vale la desaceleración?', [2.5]],
  ['Un avión necesita llegar a 252 km/h para despegar. Si la pista mide 1225 m y parte quieto, ¿qué aceleración mínima necesita?', [2]],
  ['La velocidad de un tren baja de 30 m/s a 20 m/s mientras recorre 500 m. ¿Cuánto tiempo le llevó?', [20]],
  ['Un ascensor sube 12 m en 8 s a velocidad constante con 5 personas de 70 kg. La cabina pesa 4500 N. ¿Qué potencia entrega el motor?', [11895]],
  ['Desde un puente dejo caer una moneda y tarda 1,5 s en tocar el agua. ¿A qué altura estaba cuando le faltaba medio segundo para llegar?', null],
  ['Se tira una pelota para arriba y llega hasta 5 m. ¿Con qué velocidad salió de la mano?', [9.899]],
  ['Una maceta cae de un balcón. Pasa por delante de una ventana de 2 m de alto en 0,2 s. ¿Desde qué altura sobre el borde de arriba de la ventana cayó?', [4.151]],
  ['Un helicóptero que sube a 10 m/s deja caer una caja cuando está a 40 m del suelo. ¿Cuánto tarda la caja en llegar al suelo?', [4.0546]],
  ['Un clavadista salta horizontalmente a 3 m/s desde una plataforma de 10 m. ¿A qué distancia de la base cae al agua?', [4.2857]],
  ['Un jugador patea a 20 m/s con 37° de inclinación. ¿A qué altura está la pelota cuando avanzó 16 m?', [7.14]],
  ['La rueda de una bicicleta tiene 70 cm de diámetro y da 3 vueltas por segundo. ¿A qué velocidad avanza?', [6.597]],
  ['Un disco de 15 cm de radio gira a 33 rpm. ¿Cuál es la aceleración centrípeta de un punto del borde?', [1.7913]],
  ['Una persona de 60 kg está parada en una balanza dentro de un ascensor que baja acelerando a 2 m/s². ¿Qué fuerza marca la balanza?', [468]],
  ['Tiran de un trineo de 40 kg con una soga que forma 60° con el suelo y una fuerza de 100 N. No hay rozamiento. ¿Con qué aceleración se mueve?', [1.25]],
  ['Un cajón de 20 kg se arrastra con 80 N y el rozamiento cinético vale 0,3. ¿Qué velocidad tiene a los 5 s si parte del reposo?', [5.3]],
  ['Dos cajas pegadas de 3 kg y 5 kg se empujan con 24 N sobre hielo. ¿Qué fuerza hace la primera sobre la segunda?', [15]],
  ['Un cuerpo de 6 kg baja por un plano inclinado de 30° a velocidad constante. ¿Cuánto vale el coeficiente de rozamiento?', [0.57735]],
  ['Un nene de 25 kg se sienta a 2 m del centro de un subibaja. ¿A qué distancia del centro tiene que sentarse su papá de 80 kg para equilibrarlo?', [0.625]],
  ['Dos personas llevan un cajón de 600 N colgado de una barra de 3 m. El cajón cuelga a 1 m de Juan. ¿Cuánta fuerza hace Juan?', [400]],
  ['Para aflojar una tuerca hace falta un momento de 45 N·m. Si la llave mide 30 cm, ¿con qué fuerza hay que empujar en la punta?', [150]],
  ['Una bomba eleva 200 litros de agua por minuto a 15 m de altura. ¿Qué potencia mínima tiene?', [490]],
  ['Un motor de 2 kW trabaja durante 3 horas. ¿Cuánta energía consume en kWh?', [21600000]],
  ['Un auto de 1200 kg que va a 90 km/h frena hasta 36 km/h. ¿Cuánta energía cinética pierde?', [315000]],
  ['Se suelta una bolita de 200 g desde 1,8 m y rebota hasta 1,2 m. ¿Cuánta energía perdió en el rebote?', [1.176]],
  ['Un resorte de 400 N/m se comprime 5 cm y dispara una bola de 20 g. ¿Con qué velocidad sale?', [7.0711]],
  ['Un carrito baja sin rozamiento desde 5 m de altura y sube una loma de 3 m. ¿Con qué velocidad pasa por arriba de la loma?', [6.261]],
  ['Una caja de 10 kg se desliza 4 m por un piso con μ = 0,25 hasta parar. ¿Qué trabajo hizo el rozamiento?', [98]],
  ['En un tubo en U hay agua de un lado y aceite de 800 kg/m³ del otro. La columna de aceite mide 25 cm. ¿Cuánto mide la de agua sobre el nivel de separación?', [0.2]],
  ['Un buzo está a 25 m de profundidad en un lago. ¿Qué presión total soporta si la atmosférica es 101 kPa?', [346000]],
  ['El pistón chico de un gato hidráulico tiene 2 cm de diámetro y el grande 20 cm. ¿Qué fuerza hay que hacer para levantar un auto de 1000 kg?', [98]],
  ['Una piedra pesa 30 N en el aire y 18 N sumergida en agua. ¿Cuál es su volumen?', [0.0012245]],
  ['Un bloque de madera de 600 kg/m³ flota en agua. ¿Qué porcentaje queda afuera?', [40,0.4]],
  ['Una persona de 70 kg usa zapatos con una suela de 200 cm² cada uno. ¿Qué presión hace parada en un solo pie?', [34300]],
  ['Un auto va a 72 km/h y el conductor tarda 0,8 s en reaccionar antes de frenar a 5 m/s². ¿Qué distancia total recorre hasta detenerse?', [56]],
  ['Un camión de 3000 kg a 10 m/s choca con un auto parado de 1000 kg y quedan enganchados. ¿A qué velocidad siguen?', [7.5]],
  ['Una pelota de 0,5 kg llega a 10 m/s y rebota a 8 m/s en sentido contrario. ¿Cuál fue el impulso?', [9]],
  ['Un péndulo tarda 40 s en dar 20 oscilaciones completas. ¿Cuánto mide el hilo?', [0.99295]],
  ['Tres resistencias de 6 Ω, 3 Ω y 2 Ω en paralelo están conectadas a 12 V. ¿Qué corriente total circula?', [12]],
  ['Un auto toma una curva de 50 m de radio sin peralte. El coeficiente de rozamiento es 0,8. ¿Cuál es la máxima velocidad para no derrapar?', [19.799]],
  ['Un ciclista va la primera hora a 20 km/h, descansa media hora y después hace 15 km en 45 minutos. ¿Cuál fue la velocidad media de todo el viaje?', [4.321]],
  ['Un bloque de 2 kg cuelga de una cuerda y se lo sube con aceleración de 1,2 m/s². ¿Cuál es la tensión?', [22]],
  ['Una moto que va a 15 m/s acelera y en 6 s recorre 126 m. ¿A qué velocidad llega?', [27]],
  ['¿Qué fuerza hay que hacer para que un carro de 80 kg pase de 2 m/s a 6 m/s en 4 m, sin rozamiento?', [320]],
  ['Un auto va a 72 km/h y el conductor tarda 0,8 s en reaccionar antes de frenar a 5 m/s². ¿Qué distancia recorre antes de frenar?', [16]],
  ['Uno camina 60 m al norte y el otro 80 m al sur desde la misma esquina. ¿Qué distancia hay entre los dos?', [140]],
  ['Uno camina 60 m al norte y el otro 80 m al norte desde la misma esquina. ¿Qué distancia hay entre los dos?', [20]],
  ['Un péndulo da 20 oscilaciones en 40 s. ¿Cuál es su período?', [2]],
  ['Un auto de 1200 kg acelera de 36 km/h a 90 km/h. ¿Cuánta energía cinética pierde?', null],
  ['Dos cajas en contacto de 3 kg y 5 kg están sobre hielo. Se empuja la de 3 kg con 24 N. ¿Qué fuerza hace la primera sobre la segunda?', [15]],
  ['Dos cajas en contacto de 3 kg y 5 kg están sobre hielo. Se empuja la de 5 kg con 24 N. ¿Qué fuerza se hacen entre ellas?', [9]],
  ['Se suelta una bolita de 200 g desde 1,2 m y rebota hasta 1,8 m. ¿Cuánta energía perdió en el rebote?', null],
  ['Un auto parte del reposo y acelera a 2 m/s² durante 6 s. ¿Qué distancia recorre en el último segundo?', [11]],
];
const CALLA = 5; // cuántos todavía no sabe

const da = t => { const x = respuestaDelMotor(t, 'es', () => ({ nombre: 'x', cita: '' }), []); return x?.estado !== 'resuelto' ? null : x.motor.c.resultados.flatMap(y => { const f = unidadPorNombre(y.unidad)?.factor; return [y.valor, y.otra].filter(Number.isFinite).map(n => Math.abs(typeof f === 'number' ? n * f : n)); }); };

test('ninguno recibe un número equivocado', () => {
  const malos = CASOS.map(([t, e]) => [t, e, da(t)]).filter(([, e, v]) => v && !(e && e.some(z => v.some(n => Math.abs(n - z) <= 0.012 * z)))).map(([t, e, v]) => `da ${v}, y es ${e} — ${t}`);
  assert.deepEqual(malos, []);
});

test('y casi todos los resuelve', () => {
  const callados = CASOS.filter(([t, e]) => e && !da(t)).map(([t]) => t);
  assert.ok(callados.length <= CALLA, callados.join('\n'));
});
