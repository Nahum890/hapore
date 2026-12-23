// Una ficha contesta aunque la pregunta venga negada, al revés o por otro factor. Si
// empezara con «Sí», «No» o «Porque», le estaría contestando eso a otra pregunta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONCEPTOS } from '../src/ai/motor/conceptos.js';
import { topicTutorAnswer } from '../src/ai/topicTutor.js';

const ABRE_ES = /^(?:sí|no|porque|depende|claro|para que|cuatro|el doble|se (?:duplica|multiplica)|un poquito)(?![a-záéíóúñ])/i, ABRE_GN = /^(?:heẽ|nahániri|ndaha’éi|ndaipóri|odepende|péva|michĩmi)(?![a-zãẽĩõũỹ’])/i;

test('ninguna ficha empieza contestando a otra pregunta', () => {
  const malas = CONCEPTOS.filter(f => ['concepto', 'trampa'].includes(f.clase) && f.id !== 'cable-pelado').flatMap(f => [ABRE_ES.test(f.es) && `${f.id} (es)`, ABRE_GN.test(f.gn) && `${f.id} (gn)`]).filter(Boolean);
  assert.deepEqual(malas, []);
});

// Las 29 preguntas con las que un ataque logró una respuesta al revés.
const CASOS = [
  ['si la velocidad es cero, la aceleración también es cero, ¿no?', /velocidad puede ser cero y la aceleración no/], ['cuando la velocidad es cero no puede haber aceleración, ¿verdad?', /velocidad puede ser cero y la aceleración no/],
  ['un camión parado no tiene inercia porque está quieto, ¿no?', /inercia depende de la masa/], ['¿una moto tiene más inercia que un camión porque va más rápido?', /inercia depende de la masa/],
  ['si salto en un colectivo en movimiento caigo más atrás, ¿no es cierto?', /caés en el mismo lugar/], ['si salto en el colectivo y el colectivo va a velocidad constante, ¿caigo atrás?', /caés en el mismo lugar/],
  ['en un tobogán más alto bajo más lento, ¿no?', /con más velocidad/], ['¿por un tobogán más alto tardo menos en bajar?', /No quiere decir que tardes menos/],
  ['si duplico la masa, ¿qué pasa con la energía cinética?', /doble de masa, solo se duplica/], ['¿al triple de altura qué pasa con la energía potencial?', /al triple, el triple/], ['si la altura es la mitad, ¿qué pasa con la energía potencial?', /a la mitad, la mitad/],
  ['si disparo una bala para arriba y al mismo tiempo suelto otra, ¿cuál cae primero?', /hacia arriba[^.]*después/],
  ['¿por qué cuando el ascensor frena al subir me siento más pesado?', /frenar mientras sube[^.]*más liviano/], ['¿por qué al frenar el ascensor que baja me siento más liviano?', /frenar mientras baja[^.]*más pesado/], ['cuando el ascensor sube a velocidad constante me siento más pesado, ¿por qué?', /velocidad constante, la normal es igual a tu peso/],
  ['¿por qué un camión cargado abajo vuelca más fácil?', /carga arriba vuelca más fácil/], ['en el punto más alto la aceleración es g y no cero, ¿verdad?', /sigue siendo g/], ['si pateo con el doble de velocidad llega cuatro veces más lejos, ¿no?', /cuatro veces más lejos, no el doble/],
  ['un cuerpo puede seguir moviéndose sin que haya una fuerza, ¿verdad?', /no hace falta una fuerza/], ['subir la escalera corriendo es el mismo trabajo que caminando, ¿no?', /es el mismo trabajo/], ['si voy al doble de velocidad y la distancia es el doble, ¿tardo la mitad?', /distancia también es el doble, tardás lo mismo/],
  ['con 30 grados y 60 grados no llega igual de lejos, ¿cierto?', /llega igual de lejos/], ['¿por qué en la Luna se salta más bajo?', /se salta más alto/], ['¿por qué escucho el trueno antes de ver el rayo?', /primero se ve el rayo/], ['¿por qué el picaporte está cerca de la bisagra?', /lejos de la bisagra/],
  ['¿por qué cuesta más seguir empujando un ropero que arrancarlo?', /Cuesta más arrancar/], ['¿por qué un taco fino no se clava en el pasto?', /se clava en el pasto más/], ['un camión cargado frena en menos distancia que uno vacío, ¿por qué?', /cargado necesita más distancia/], ['¿por qué un auto liviano frena más tarde que un camión cargado?', /cargado necesita más distancia/],
  ['al doble de masa, ¿cuánto más tardo en frenar?', /doble de masa, el doble de distancia y el doble de tiempo/], ['si triplico la masa, ¿qué pasa con la aceleración?', /al triple, la tercera parte/], ['el sonido viaja más rápido que la luz, ¿no?', /La luz es muchísimo más rápida/],
  ['¿es correcto que g sea 9,8?', /g vale aproximadamente 9,8/],
];
for (const [pregunta, dice] of CASOS) test(`«${pregunta}»`, () => {
  const { message } = topicTutorAnswer(pregunta, [], 'es') ?? { message: '(nada)' };
  assert.doesNotMatch(message, ABRE_ES);
  assert.match(message, dice);
});
