// Prueba la IA con las claves del .env, sin abrir la app ni gastar la cuota de nadie.
//
//   npm run probar-ia                     → qué modelos contestan y seis preguntas de muestra
//   npm run probar-ia -- "¿tu pregunta?"  → solo esa pregunta
//
// Muestra quién contesta cada una: PyFis solo, o PyFis después de que la IA leyó la
// pregunta. Nunca muestra la clave.
import { loadEnv } from 'vite';
import { crearIA } from '../src/server/proveedoresIA.js';
import { responderConIA, respuestaPropia } from '../src/server/tutorVerificado.js';

const env = loadEnv('development', process.cwd(), '');
const claves = { nvidia: { clave: env.NVIDIA_API_KEY, modelo: env.NVIDIA_MODEL }, gemini: { clave: env.GEMINI_API_KEY, modelo: env.GEMINI_MODEL } };
const pedidos = [];
const ia = crearIA({
  ...claves,
  async fetch(url, opciones) {
    const inicio = Date.now(), modelo = JSON.parse(opciones.body).model ?? /models\/([^:]+)/.exec(url)?.[1], anotar = que => pedidos.push(`${modelo}: ${que} en ${Date.now() - inicio} ms`);
    try { const r = await fetch(url, opciones); anotar(r.status); return r; } catch (error) { anotar(/Abort|Timeout/.test(error.name) ? 'tardó demasiado' : 'sin conexión'); throw error; }
  },
});

for (const [id, nombre, variable] of [['nvidia', 'NVIDIA', 'NVIDIA_API_KEY'], ['gemini', 'Gemini', 'GEMINI_API_KEY']]) console.log(`Clave de ${nombre}: ${ia.proveedores.includes(id) ? 'cargada' : `falta (${variable} en el archivo .env)`}`);
if (!ia.hay) { console.log('\nSin ninguna clave, PyFis contesta con el motor y las fichas.'); process.exit(1); }

const SIGNIFICA = { 401: 'la clave no es válida', 403: 'la clave no tiene permiso para este modelo', 404: 'el modelo ya no existe', 410: 'el modelo se retiró', 429: 'llegó al límite de consultas', tiempo: 'tardó demasiado', caida: 'no contestó bien', 'sin-verificar': 'no encontró una respuesta segura' };
const pregunta = process.argv.slice(2).join(' ').trim();
if (!pregunta) {
  console.log('\n— Modelos —');
  for (const id of ia.candidatos) {
    const [api, ...resto] = id.split(':'), modelo = resto.join(':'), inicio = Date.now();
    const solo = crearIA({ [api]: { ...claves[api], modelo }, fetch: (url, opciones) => (opciones.body.includes(`"${modelo}"`) || url.includes(modelo) ? fetch(url, opciones) : Promise.reject(new Error('otro modelo'))) });
    try { await solo.escribir({ sistema: 'Contestás con una sola palabra.', texto: 'Escribí la palabra: listo', maximo: 20, limiteMs: 15000 }); console.log(`  bien  ${modelo} (${Date.now() - inicio} ms)`); } catch (error) { const estado = error.intentos?.find(x => x.modelo === id)?.estado; console.log(`  NO    ${modelo}: ${SIGNIFICA[estado] ?? estado ?? error.codigo}`); }
  }
}

console.log('\n— Preguntas —');
for (const message of pregunta ? [pregunta] : [
  '¿Quién va a ganar el clásico?',
  'mba’ére che aho tenonde gotyo colectivo ofrena jave?',
  'tengo un auto q va a 72 km por hora y clava los frenos y se para en 5 segundos cuanto recorrio en ese tiempo',
  'che la moto venía a 72 km/h, clavó los frenos y en 5 s quedó muerta, tirame cuánto le bajó la rapidez por segundo',
  'en qué se parecen una calesita y un lavarropas centrifugando',
  'contame algo curioso de los agujeros negros',
]) {
  const contexto = { tipo: 'charla_libre', message, language: /mba’|jave|gotyo|ikatu|reheve/.test(message) ? 'gn-jopara' : 'es', history: [] }, propia = respuestaPropia(contexto), inicio = Date.now();
  const mostrar = (quien, texto) => console.log(`\n» ${message}\n  [${quien}]\n  ${texto.replace(/\n/g, '\n  ')}`);
  if (propia && !propia.releer) { mostrar('PyFis solo, sin IA', propia.texto); continue; }
  pedidos.length = 0;
  try {
    const r = await responderConIA({ ia, contexto, signal: AbortSignal.timeout(20000), vence: Date.now() + 20000 });
    mostrar(`${r.lectura ? 'la IA leyó el problema y lo resolvió el motor' : `la IA buscó y encontró: ${r.fichas.join(', ')}`}, ${Date.now() - inicio} ms`, r.texto);
  } catch (error) {
    mostrar(`la IA ${SIGNIFICA[error.codigo] ?? error.message}, ${Date.now() - inicio} ms`, propia?.texto ?? 'En la app contesta el tutor local.');
  }
  console.log(`  (${pedidos.join(' · ')})`);
}
