// Seguir una charla: contestar el dato que el tutor pidió, preguntar «¿da 360 m?»
// y cambiar un dato. Cada caso es una charla entera por el tutor, como en la app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RuleTutorProvider from '../src/ai/RuleTutorProvider.js';

async function charlar(mensajes, language = 'es') {
  const tutor = new RuleTutorProvider(), history = [];
  let message = '';
  for (const m of mensajes) {
    const r = await tutor.respond({ tipo: 'charla_libre', message: m, history: [...history], language });
    message = r.message.replace(/[\u00a0\u2009\u202f]/g, ' ');
    history.push({ role: 'user', content: m, text: m }, { role: 'tutor', content: message, text: message, widget: r.widget });
  }
  return message;
}
const caso = (mensajes, dice, noDice, language) => test(mensajes.join(' → '), async () => {
  const message = await charlar(mensajes, language);
  assert.match(message, dice);
  if (noDice) assert.doesNotMatch(message, noDice);
});

const AUTO = 'Un auto recorre 100 m. ¿A qué velocidad va?', CAMINA = 'Ramona camina a 1,5 m/s y tarda 4 minutos. ¿Qué distancia recorre?', FRENA = 'Un auto va a 20 m/s y frena durante 4 s. ¿Qué aceleración tiene?';

// «Me falta el tiempo» → «10 s».
for (const m of ['10 s', 'en 10 segundos', 'el tiempo es 10 s', 'tarda 10 s', '10 segundos', 'son 10 s', 'tiempo: 10 s', 't = 10 s', 'ah, 10 s']) caso([AUTO, m], /v = 10 m\/s/);
caso([AUTO, '10'], /unidad/, /Resultado/);
caso([AUTO, '10', 'segundos'], /v = 10 m\/s/);
caso([AUTO, '10', '10 s'], /v = 10 m\/s/);
caso([AUTO, '10 s', '¿y en km/h?'], /36 km\/h/);
caso([AUTO, '10 s', '¿y en 20 s?'], /v = 5 m\/s/);
caso([AUTO, '5 kg'], /tiempo/, /Resultado/);
caso([AUTO, 'no sé'], /inventado/, /Resultado/);
caso([AUTO, 'no dice'], /inventado/, /Resultado/);
for (const m of ['se detiene', 'la final es 0', 'para del todo', 'termina quieto', 'la velocidad final es 0', '0 m/s', 'cero']) caso([FRENA, m], /a = −5 m\/s²/);
caso([FRENA, '8 m/s'], /a = −3 m\/s²/);
caso([FRENA, 'hasta 8 m/s'], /a = −3 m\/s²/);
caso(['¿Qué fuerza acelera un auto a 3 m/s²?', '1000 kg'], /F = 3 000 N/);
caso(['¿Qué fuerza acelera un auto a 3 m/s²?', 'pesa 1000 kg'], /F = 3 000 N/);
caso(['Una fuerza de 200 N aprieta un clavo. ¿Qué presión hace?', '2 cm²'], /1 000 000 Pa/);
caso(['¿Qué energía potencial tiene una maceta de 2 kg?', 'está a 5 m'], /98 J/);
caso(['¿Qué trabajo hace una fuerza de 50 N?', '4 m'], /200 J/);
caso(['Peteĩ auto oho 100 m. ¿Mba’e velocidad-pe oho?', '10 s'], /v = 10 m\/s/, null, 'gn-jopara');
caso(['Peteĩ auto oho 100 m. ¿Mba’e velocidad-pe oho?', 'ndaikuaái'], /inventado/, /Resultado/, 'gn-jopara');
// Si en el medio se habló de otra cosa, «10 s» ya no completa nada.
caso([AUTO, '¿qué es la inercia?', '10 s'], /./, /Resultado/);

// «¿Da 360 m?», «360»: es su resultado, y se comprueba.
for (const m of ['¿da 360 m?', '¿360 m?', '360 m?', 'da 360 m no?', 'son 360 metros', 'entonces son 360 m?', '360', '¿360 m, verdad?', 'creo que son 360 m', 'es 360 m']) caso([CAMINA, m], /está bien!/);
for (const m of ['¿da 400 m?', '¿400 m?', '6', 'son 400 metros']) caso([CAMINA, m], /Todavía no/);
caso([CAMINA, '¿y 6 minutos?'], /540 m/);
caso([CAMINA, '¿y si son 6 minutos?'], /540 m/);
caso([`${CAMINA} ¿Da 360 m?`], /está bien!/);
caso([`${CAMINA} ¿Son 500 m?`], /Todavía no/);
caso([`${CAMINA} 360 m`], /está bien!/);
caso([CAMINA, 'ose 360 m'], /oĩ porã!/, null, 'gn-jopara');
caso([CAMINA, '360 m piko?'], /oĩ porã!/, null, 'gn-jopara');
caso(['¿Cuánto pesa una bolsa de arena? Es de 5 kg'], /49 N/);
caso(['¿Cuánto tarda en caer una piedra? Son 20 m'], /2,02 s/);
caso(['Un auto va a 90 km/h. Expresá esa velocidad en m/s.', 'me dio 25 m/s'], /está bien/i);
caso(['Un auto va a 90 km/h. Expresá esa velocidad en m/s.', 'me dio 30 m/s'], /Todavía no/);
// Pide el paso 2 de un problema de un paso: se explica el que hay.
caso([CAMINA, 'no entendí el paso 2'], /un solo paso[^]*Vamos despacio/);

// Lo que el enunciado nombra y no dice: la altura del puente, a qué distancia
// estaba el árbol, la velocidad del otro. Suponerlo sería inventar: se pide.
const FALTA = [
  ['Desde una terraza se lanza hacia arriba una bola con 20 m/s. ¿Con qué rapidez llega al suelo?', /falta: la altura de la terraza/, '25 m', /29,83 m\/s/],
  ['Desde un puente se lanza una piedra hacia arriba con 10 m/s. ¿Cuánto tarda en caer al agua?', /falta: la altura del puente/, '15 m', /3,05 s/],
  ['Desde una plataforma se lanza una pelota a 20 m/s con 30°. ¿A qué distancia cae?', /falta: la altura de la plataforma/, '15 m', /52,7[56] m/],
  ['Desde un globo que sube a 5 m/s se suelta una bolsa de arena. ¿Cuánto tarda en llegar al suelo?', /falta: la altura del globo/, '100 m', /5,06 s/],
  ['Una pelota se suelta. ¿A qué altura del suelo está 3 s después?', /falta: la altura desde donde cae/, '80 m', /35,9 m/],
  ['Un jugador patea un tiro libre a 20 m/s con un ángulo de 30°. ¿A qué altura pasa la pelota por la línea del arco?', /falta: a qué distancia está ese lugar/, '20 m', /5,01 m/],
  ['Un auto que va a 20 m/s ve un árbol caído y frena con 4 m/s². ¿A cuántos metros del árbol se detiene?', /falta: a qué distancia estaba/, '60 m', /10 m/],
  ['Una pelota se lanza verticalmente hacia arriba desde el suelo. ¿A qué altura está 3 segundos después?', /falta: la velocidad con que lo lanzan/, '20 m/s', /15,9 m/],
  ['Carla camina y su hermano va en bici a 12 km/h. Salen juntos y van en el mismo sentido. Después de 30 minutos, ¿qué distancia los separa?', /falta: la velocidad del otro/],
  ['Una pelota rueda cuesta abajo partiendo del reposo y llega a 4,5 m/s. ¿Cuál es su aceleración y cuánto habrá rodado a los 6 s?', /en cuánto tiempo llega/],
];
for (const [problema, pide, dato, sale] of FALTA) {
  caso([problema], pide, /Resultado/);
  if (dato) caso([problema, dato], sale, /todavía no/);
}
// Y donde no hace falta, no se pide.
caso(['Desde una terraza se lanza hacia arriba una bola con 20 m/s. ¿Qué altura máxima alcanza?'], /20,41 m[^]*desde donde sale/);
caso(['Un chico en un balcón lanza hacia arriba una pelota a 10 m/s. ¿Cuánto tarda en volver a su mano?'], /2,04 s/);
caso(['Desde un puente se suelta una piedra y tarda 3 s en llegar al agua. ¿Con qué velocidad llega?'], /29,4 m\/s/);
caso(['Desde un puente se suelta una piedra y tarda 3 s en llegar al agua. ¿Qué altura tiene el puente?'], /44,1 m/);
caso(['Una piedra cae de un árbol y llega al suelo con 9,8 m/s. ¿Qué altura tiene el árbol?'], /4,9 m/);
caso(['Se lanza una pelota hacia arriba a 20 m/s. ¿Cuánto tarda en volver al suelo?'], /4,08 s/);
caso(['Un auto que va a 20 m/s frena con 4 m/s². ¿A cuántos metros de donde empezó a frenar se detiene?'], /50 m/);
// «20 m» sirve para dos de las cosas que faltan: se pregunta cuál es.
caso(['Un chico lanza una pelota a 20 m/s. ¿Con qué ángulo la tiró?', '20 m'], /¿20 m es la altura máxima o el alcance\?/, /Resultado/);
caso(['Un chico lanza una pelota a 20 m/s. ¿Con qué ángulo la tiró?', 'el alcance es 20 m'], /15[^]*75|14,67[^]*75,33/);
// «De cada lado», «el otro pistón»: un número solo podría ir al lugar equivocado.
caso(['Una prensa hidráulica tiene émbolos de 4 cm y 40 cm de diámetro. ¿Qué fuerza se necesita en el chico para levantar un peso en el grande?', '9800 N'], /problema entero|F_?\{?1\}? = 98 N/, /980 000/);
caso(['Un nene de 25 kg está sentado en un subibaja y su amiga lo equilibra sentada a 2 m del eje. ¿Cuál es la masa de la amiga?', '2,4 m'], /problema entero|30 kg/, /20,83/);
