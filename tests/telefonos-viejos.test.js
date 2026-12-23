// Los iPhone con iOS anterior a 16.4 no entienden (?<=…) ni (?<!…). El motor del chat
// las usa, y en esos aparatos se avisa (SinChat.jsx). Ninguna otra pantalla puede
// arrastrarlas: una sola alcanza para que no abran ni las lecciones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const abrir = (de, a) => { const p = resolve(dirname(de), a.split('?')[0]); return [p, `${p}.js`, `${p}.jsx`].find(x => /\.jsx?$/.test(x) && existsSync(x)) ?? null; };

/** Los archivos que se bajan sí o sí al abrir `entrada`, con el camino que lleva a cada uno. */
function queArrastra(entrada) {
  const via = new Map([[entrada, null]]), cola = [entrada];
  while (cola.length) {
    const archivo = cola.shift();
    for (const m of readFileSync(archivo, 'utf8').matchAll(/^\s*(?:import|export)\s[^;]*?from\s+['"](\.[^'"]+)['"]|^\s*import\s+['"](\.[^'"]+)['"]/gm)) {
      const p = abrir(archivo, m[1] ?? m[2]);
      if (p && !via.has(p)) { via.set(p, archivo); cola.push(p); }
    }
  }
  return via;
}

test('en un iPhone viejo anda todo menos el chat', () => {
  const app = resolve(SRC, 'App.jsx'), pantallas = [...readFileSync(app, 'utf8').matchAll(/import\('(\.\/[^']+)'\)/g)].map(m => resolve(SRC, m[1]));
  assert.ok(pantallas.length > 15, 'encontró las pantallas');
  const malos = [];
  for (const entrada of [resolve(SRC, 'main.jsx'), app, resolve(SRC, 'legacy/RepasoReview.jsx'), ...pantallas]) {
    if (/TutorChat\.jsx$/.test(entrada)) continue;
    const via = queArrastra(entrada);
    for (const archivo of via.keys()) {
      if (/SinChat\.jsx$/.test(archivo) || !/\(\?<[=!]/.test(readFileSync(archivo, 'utf8'))) continue;
      const camino = []; for (let x = archivo; x; x = via.get(x)) camino.unshift(relative(SRC, x));
      malos.push(camino.join(' > '));
    }
  }
  assert.deepEqual(malos, []);
});
