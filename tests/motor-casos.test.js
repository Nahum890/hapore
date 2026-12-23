// Casos sueltos con su resultado hecho a mano: lo que alguna vez salió mal o el
// tutor no entendía. Cada uno pasa por el tutor entero, como en la app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RuleTutorProvider from '../src/ai/RuleTutorProvider.js';

// [mensaje (o charla), lo que tiene que decir, lo que no puede decir]
const CASOS = [
  // «Frena en 4 s» es el tiempo que tarda en detenerse, y se avisa que se tomó así.
  ['Un auto va a 20 m/s y frena en 4 s. ¿Qué aceleración tiene?', /a = −5 m\/s²[^]*se detiene/],
  ['Una moto que va a 72 km/h frena en 50 m. ¿Cuánto vale la aceleración?', /a = −4 m\/s²/],
  ['un auto ba a 20 ms y frena en 4 seg q aceleracion tiene', /a = −5 m\/s²/],
  ['Un auto va a 20 m/s y frena durante 4 s. ¿Qué aceleración tiene?', /me falta uno de estos datos: la velocidad final \(o si se detiene\) o la distancia/, /Resultado/],
  ['Un auto que va a 20 m/s frena en 4 s hasta 8 m/s. ¿Qué aceleración tiene?', /a = −3 m\/s²/],
  // La masa no cambia de un lugar a otro.
  ['¿Cuánto es la masa en la Luna de una mochila de 30 kg?', /m = 30 kg/],
  ['Una persona tiene 60 kg de masa en la Tierra. ¿Cuál es su masa en la Luna?', /m = 60 kg/],
  [['¿Cuánto pesa en la Luna una mochila de 30 kg?', '¿y la masa allá cuánto es?'], /30 kg/],
  ['Un auto parte del reposo con a = 2 m/s². ¿Qué velocidad alcanza?', /me falta uno de estos datos: el tiempo o la distancia/],
  // El último número de la pregunta es un dato, no «me dio tanto».
  ['¿Qué presión hace una fuerza de 100 N si el área es 0,5 m²?', /p = 200 Pa/, /comprobarlo\. Para/],
  ['¿Qué energía cinética tiene un auto de 1000 kg si la velocidad es de 72 km/h?', /200 000 J/],
  ['¿Cuál es la velocidad final si v0 = 5 m/s, t = 3 s y a = 2 m/s²?', /11 m\/s/],
  ['¿Cuánto es el trabajo de una fuerza de 20 N si la distancia es 5 m?', /100 J/],
  ['¿Qué fuerza hace falta para darle 3 m/s² a una masa que es de 5 kg?', /15 N/],
  ['¿Cuál es la fuerza de rozamiento si μ = 0,3 y N = 200 N?', /60 N/],
  ['¿Cuál es la fuerza de rozamiento si la normal es de 200 N y el coeficiente de rozamiento es 0,3?', /60 N/],
  ['La fuerza de rozamiento es de 30 N y la normal de 120 N. ¿Cuál es el coeficiente de rozamiento?', /μ = 0,25/],
  ['Si la fuerza de rozamiento es 45 N y el coeficiente de rozamiento es 0,3, ¿cuánto vale la normal?', /N = 150 N/],
  ['Una roca pesa 16,2 N en la Luna (g = 1,62 m/s²). ¿Cuál es su masa y cuánto pesaría en la Tierra?', /10 kg[^]*98 N/],
  ['¿Qué fuerza soporta una persona de 60 kg en un ascensor que sube con a = 2 m/s²?', /708 N/],
  ['Un perro pesa 147 N en la Tierra. ¿Cuál será su masa en Marte, donde g = 3,71 m/s²?', /m = 15 kg/, /39,6|tu resultado/],
  // La notación científica, como la escribe la app y como la escribe cada uno.
  ['La luz del Sol tarda 500 s en llegar a la Tierra y viaja a 3 × 10⁸ m/s. ¿Qué distancia recorre?', /1,5 × 10¹¹ m/],
  [['La luz del Sol tarda 500 s en llegar y viaja a 300 000 km/s. ¿Qué distancia recorre?', 'Me dio 1,5 × 10¹¹ m, ¿está bien?'], /está bien!/],
  ['¿Qué fuerza acelera un camión de 2.10^3 kg a 3 m/s²?', /F = 6 000 N/],
  ['¿Qué fuerza acelera un camión de 2,5 . 10^3 kg a 2 m/s²?', /F = 5 000 N/],
  ['¿Qué fuerza acelera un camión de 10³ kg a 3 m/s²?', /F = 3 000 N/],
  ['¿Qué fuerza acelera un camión de 2 por 10 a la 3 kg a 3 m/s²?', /F = 6 000 N/],
  ['¿Qué fuerza acelera un camión de 2*10**3 kg a 3 m/s²?', /F = 6 000 N/],
  ['¿Qué fuerza acelera una bolita de 5 × 10⁻³ kg a 2 m/s²?', /F = 0,01 N/],
  // Pero si nombra lo mismo que se pide, sí es su resultado.
  ['cual es la fuerza si m = 2 kg y a = 3 m/s2, F = 6 N?', /está bien/],
  ['un auto de 1000 kg acelera a 2 m/s², la fuerza es 2000 N?', /está bien/],
  ['un auto de 1000 kg acelera a 2 m/s², la fuerza es 500 N?', /Todavía no/],
  ['¿Cuál es la velocidad angular del minutero de un reloj?', /0,00175 rad\/s/],
];

for (const [mensaje, dice, noDice] of CASOS) {
  const charla = [mensaje].flat();
  test(charla.join(' → '), async () => {
    const tutor = new RuleTutorProvider(), history = [];
    let message = '';
    for (const m of charla) {
      const r = await tutor.respond({ tipo: 'charla_libre', message: m, history: [...history], language: 'es' });
      message = r.message;
      history.push({ role: 'user', content: m, text: m }, { role: 'tutor', content: message, text: message, widget: r.widget });
    }
    message = message.replace(/[\u00a0\u2009\u202f]/g, ' ');
    assert.match(message, dice);
    if (noDice) assert.doesNotMatch(message, noDice);
  });
}
