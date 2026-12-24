// Dos filtros generales. Nacieron de la medición a ciegas: los errores que quedaban
// no eran de cuentas sino de lectura.
//  1. El mismo problema dicho de otra manera (en km/h, en gramos, sin tildes, al
//     revés, con «hola profe») tiene que dar lo mismo o callarse. Nunca otro número.
//  2. Si la pregunta es por una parte («un segundo antes de llegar», «en la segunda
//     mitad»), no vale contestar con el total.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerMensaje as leerPedido } from '../src/ai/motor/conversar.js';
import { leer, resolverLectura, unidadPorNombre } from '../src/ai/motor/index.js';
import ataque from './datos/ataque.json' with { type: 'json' };
import problemas from './datos/problemas.json' with { type: 'json' };
import reserva from './datos/reserva.json' with { type: 'json' };

const TEXTOS = [...new Set([...ataque.map(c => c.t), ...problemas.map(p => p.texto), ...reserva.map(c => c.t)])];
const num = s => Number(s.replace(/(?<=\d)[. ](?=\d{3}\b)/g, '').replace(',', '.')), escribe = n => String(Number(n.toPrecision(10))).replace('.', ',');
const N = '(?<![\\d.,/^x-] ?)(?<!\\d,? (?:y|e) |\\d, )(\\d+(?:[.,]\\d+)?) ?';
const aUnidad = (fin, por, u) => x => (/ y medi[oa]\b/.test(x) ? x : x.replace(new RegExp(`${N}${fin}`, 'g'), (m, n) => (Number.isFinite(num(n)) ? `${escribe(num(n) * por)} ${u}` : m)));
const LETRAS = { 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 8: 'ocho', 10: 'diez', 20: 'veinte', 30: 'treinta', 40: 'cuarenta', 50: 'cincuenta', 100: 'cien' };
const FORMAS = {
  'con saludo': x => `Hola profe, ayudame con esto porfa: ${x} Gracias!`,
  'sin tildes ni «¿»': x => x.normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]/g, '').replace(/[¿¡]/g, ''),
  'en km/h': aUnidad('m\\/s(?![²2^\\d])\\b(?! ?\\^)', 3.6, 'km/h'),
  'en m/s': aUnidad('km\\/h\\b', 1 / 3.6, 'm/s'),
  'en gramos': aUnidad('kg\\b(?!\\/| ?[·/])', 1000, 'g'),
  'en centímetros': aUnidad('m\\b(?![/²³^]| ?[·/])', 100, 'cm'),
  'en segundos': aUnidad('min(?:utos?)?\\b', 60, 's'),
  'con «hallar»': x => x.replace(/¿(?:Cuál|cuál) es (?=(?:la|el|su)\b)/g, 'Hallar ').replace(/\?/g, '.'),
  'con «rapidez»': x => x.replace(/\bvelocidad\b/g, 'rapidez'),
  'con otro nombre': x => x.replace(/\b[Uu]n auto\b/g, 'un vehículo').replace(/\b[Ee]l auto\b/g, 'el vehículo').replace(/\bcuerpo\b/g, 'objeto').replace(/\bpiso\b/g, 'suelo').replace(/\btarda\b/g, 'demora'),
  'sin espacios y con punto': x => x.replace(/(\d) (kg|km|cm|m|s|N|J|W|h|min)\b/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2'),
  'con la pregunta primero': x => { const p = x.match(/^(.*?[.]) (¿[^?]*\?)$/s); return p ? `${p[2]} ${p[1]}` : x; },
  'con números en letras': x => x.replace(/(?<![\d.,/^-] ?)\b(10|2|3|4|5|6|8|20|30|40|50|100) (metros|segundos|kilos|kilogramos|horas|minutos|newtons)\b/g, (_, n, u) => `${LETRAS[n]} ${u}`),
};
const alSI = y => { const f = unidadPorNombre(y.unidad)?.factor; return [y.valor, y.otra].filter(Number.isFinite).map(v => (typeof f === 'number' ? v * f : v)); };
const da = x => { const r = resolverLectura(leer(x)); return r.estado === 'resuelto' ? { v: r.c.resultados.flatMap(alSI), l: r.l } : null; };
const iguales = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 0.004 * Math.max(Math.abs(v), Math.abs(b[i])) + 1e-9);
const resueltos = TEXTOS.map(t => ({ t, r: da(t) })).filter(x => x.r);
const nombres = Object.keys(FORMAS);

test('el mismo problema dicho de otra manera no cambia de resultado', () => {
  const malos = []; let probados = 0, igual = 0;
  resueltos.forEach(({ t, r }, i) => {
    // Cuatro formas por enunciado, rotando: entre todos pasan por las trece.
    for (const k of [0, 3, 6, 9]) { const f = nombres[(i + k) % nombres.length], y = FORMAS[f](t); if (y === t) continue;
      const d = da(y); probados++; if (!d) continue; if (iguales(d.v, r.v)) igual++; else malos.push(`${f}: ${r.v} → ${d.v} — ${y}`); }
  });
  assert.deepEqual(malos, []);
  assert.ok(igual / probados > 0.93, `solo ${igual} de ${probados} siguen saliendo`);
});

const PARTES = ['un segundo antes de llegar', 'en la segunda mitad del recorrido', 'en el tercer segundo', 'cuando le faltan 3 m', 'en la última vuelta', 'cuando ya recorrió 2 m', 'en ese último tramo', 'visto desde otro auto que lo sigue', 'entre el segundo 2 y el 3', 'si la masa fuera el doble', 'al pasar por el punto medio', 'en cada tramo'];
test('si pregunta por una parte, no contesta con el total', () => {
  const malos = [];
  // En mayúsculas y con dos preguntas la frase agregada queda suelta: esos no cuentan.
  const sirven = resueltos.filter(({ t, r }) => r.l.pide.length === 1 && /^(?:distancia|tiempo|altura|velocidad|alcance|energia)/.test(r.l.pide[0].que) && /^[^?]*\?[^?]*$/.test(t) && !/velocidad constante|\bMRU\b|últim|primer|mitad|(?:segundo|tercer|cuarto|quinto) segundo/i.test(t));
  sirven.forEach(({ t, r }, i) => {
    for (const k of [0, 4, 8]) { const y = t.replace('?', ` ${PARTES[(i + k) % PARTES.length]}?`), d = da(y); if (d && iguales(d.v, r.v)) malos.push(`${r.v} — ${y}`); }
  });
  assert.deepEqual(malos, []);
});

test('«qué tan rápido va agarrando velocidad» pregunta por la aceleración', () => {
  for (const texto of ['Una caja de 10 kg recibe 50 N, ¿qué tan rápido va agarrando velocidad?', 'un auto pasa de 10 m/s a 25 m/s en 5 s, q tan rapido gana velocidad', '¿Qué tan rápido va perdiendo velocidad la moto?'])
    assert.equal(leerPedido(texto).pide[0]?.que, 'aceleracion', texto);
});
