// La web se publica en Vercel con estas protecciones. Si alguien las afloja o
// vuelve a cargar algo de otro sitio, esta prueba avisa antes de publicar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const config = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const all = Object.fromEntries(config.headers.find(rule => rule.source === '/(.*)').headers.map(({ key, value }) => [key.toLowerCase(), value]));
const policy = Object.fromEntries(all['content-security-policy'].split(';').map(part => part.trim().split(/\s+/)).filter(([name]) => name).map(([name, ...values]) => [name, values]));

test('la política de contenido solo deja cargar lo propio', () => {
  assert.deepEqual(policy['default-src'], ["'self'"]);
  assert.deepEqual(policy['script-src'], ["'self'"]);
  assert.deepEqual(policy['object-src'], ["'none'"]);
  assert.deepEqual(policy['frame-src'], ["'none'"]);
  assert.deepEqual(policy['frame-ancestors'], ["'none'"]);
  assert.deepEqual(policy['base-uri'], ["'self'"]);
  assert.deepEqual(policy['form-action'], ["'self'"]);
  // La única salida a otro servidor es la nube de clases y cuentas.
  const outside = Object.values(policy).flat().filter(value => /^https?:|\*/.test(value));
  assert.deepEqual(outside, ['https://*.supabase.co']);
});

test('siguen puestas las demás protecciones', () => {
  assert.equal(all['x-content-type-options'], 'nosniff');
  assert.equal(all['x-frame-options'], 'DENY');
  assert.equal(all['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.equal(all['cross-origin-opener-policy'], 'same-origin');
  assert.match(all['permissions-policy'], /geolocation=\(\)/);
  assert.match(all['permissions-policy'], /camera=\(self\)/);
});

test('ninguna pantalla carga letras, videos ni código de otro sitio', () => {
  const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]));
  const found = [join(root, 'index.html'), ...files(join(root, 'src')).filter(file => /\.(jsx?|css|html)$/.test(file))]
    .filter(file => /fonts\.(googleapis|gstatic)\.com|youtube(-nocookie)?\.com\/embed|cdn\.jsdelivr|unpkg\.com|<script[^>]+src=["']https?:/.test(readFileSync(file, 'utf8')));
  assert.deepEqual(found, []);
});
