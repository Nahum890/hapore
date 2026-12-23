import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONCEPTOS, responderConcepto, fichaPorId } from '../src/ai/motor/conceptos.js';

const CLASES = ['concepto', 'saludo', 'gracias', 'despedida', 'ayuda', 'fuera-de-tema', 'identidad', 'insulto', 'trampa', 'cuidado'];
const palabras = s => s.split(/\s+/).filter(p => /[\p{L}\p{N}]/u.test(p)).length;
const unicos = lista => assert.equal(new Set(lista).size, lista.length);

test('ids y preguntas sin repetir', () => {
  unicos(CONCEPTOS.map(c => c.id));
  unicos(CONCEPTOS.map(c => c.pregunta[0]));
  unicos(CONCEPTOS.map(c => c.pregunta[1]));
});

test('todos los campos en los dos idiomas, sin formato y sin pasarse de largo', () => {
  const mal = [];
  for (const c of CONCEPTOS) {
    const textos = [c.es, c.gn, ...c.pregunta];
    if (!CLASES.includes(c.clase) || c.tema === undefined || textos.length !== 4 || !textos.every(s => s?.trim())) mal.push(`${c.id}: campos`);
    if (textos.some(s => /[*#`$\\]|<[a-z/][^>]*>|https?:|www\.|\p{Extended_Pictographic}/iu.test(s))) mal.push(`${c.id}: formato`);
    for (const [idioma, s] of [['es', c.es], ['gn', c.gn]]) {
      const n = palabras(s);
      if (n > 90 || (c.clase === 'concepto' && n < 35)) mal.push(`${c.id}: ${idioma} ${n}`);
    }
  }
  assert.deepEqual(mal, []);
});

test('la pregunta de cada ficha encuentra esa misma ficha', () => {
  const mal = CONCEPTOS.map(c => `${c.id} -> ${responderConcepto(c.pregunta[0])?.id}`)
    .filter(s => { const [a, b] = s.split(' -> '); return a !== b; });
  assert.deepEqual(mal, []);
});

test('problemas con datos y mensajes que no son de una ficha dan null', () => {
  const nulos = [
    'Un auto parte del reposo y acelera a 2 m/s2 durante 5 s. ¿Qué velocidad alcanza?',
    'calculá la energía cinética de una pelota de 0,5 kg a 10 m/s',
    'se deja caer una piedra desde 45 m, cuánto tarda en llegar al suelo?',
    'si empujo una caja de 10 kg con 50 N, qué aceleración tiene?',
    'cuánto pesa una mochila de 5 kg en la luna',
    'que es la energia cinetica de un auto de 1000 kg a 20 m/s',
    'dame un ejercicio de mru',
    '¿qué es la fuerza de Lorentz?',
    'que es la presion social',
    'el auto frena',
    'caída libre desde 20 m, g = 10, ¿cuánto tarda?',
    'una pelota se patea a 20 m/s con 30°, g = 9,8. ¿cuál es el alcance?',
    'pelota', 'momento', 'fuerza', 'por qué se divide?', '',
  ];
  assert.deepEqual(nulos.filter(t => responderConcepto(t)).map(t => `${t} -> ${responderConcepto(t).id}`), []);
});

test('fichaPorId y preguntas que siguen a la anterior', () => {
  assert.equal(fichaPorId(CONCEPTOS[0].id), CONCEPTOS[0]);
  assert.equal(fichaPorId('no-existe'), null);
  assert.equal(responderConcepto('¿y el mruv?', { anterior: 'mru-que-es' })?.id, 'mruv-que-es');
  assert.equal(responderConcepto('¿y la potencial?', { anterior: 'energia-cinetica' })?.id, 'energia-potencial');
  assert.equal(responderConcepto('¿y la potencial?'), null);
  assert.equal(responderConcepto('g es 9,8 o 10?')?.id, 'g-valor');
});
