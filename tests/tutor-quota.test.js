import { test } from 'node:test';
import assert from 'node:assert/strict';
import LocalAIProvider from '../src/ai/LocalAIProvider.js';
import { DAILY_TUTOR_LIMIT, getTutorQuota, recordTutorQuery } from '../src/ai/tutorQuota.js';
import { removeKey, setActiveProfile, STORAGE_KEYS } from '../src/utils/storage.js';
import { FICHAS, FUERA_DEL_BANCO } from './ia-falsa.js';

function conRed(onLine, run) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine } });
  return Promise.resolve().then(run).finally(() => {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
    else delete globalThis.navigator;
  });
}

test('el límite diario es 15 y queda aislado por perfil', () => {
  setActiveProfile('quota-test-jean');
  removeKey(STORAGE_KEYS.TUTOR_USAGE);
  assert.equal(getTutorQuota().remaining, DAILY_TUTOR_LIMIT);
  for (let index = 0; index < DAILY_TUTOR_LIMIT; index += 1) recordTutorQuery();
  assert.equal(getTutorQuota().remaining, 0);
  setActiveProfile('quota-test-nahum');
  removeKey(STORAGE_KEYS.TUTOR_USAGE);
  assert.equal(getTutorQuota().remaining, DAILY_TUTOR_LIMIT);
  setActiveProfile(null);
});

test('un error del servicio online cae al chatbot local, etiquetado como tal', async () => {
  // Si la IA falla por cualquier motivo con conexión (sin servidor, sin
  // credencial, red rota), contesta el tutor local en vez de un error sin
  // salida; nunca se presenta esa respuesta como si viniera de la IA.
  setActiveProfile('quota-test-online-error');
  removeKey(STORAGE_KEYS.TUTOR_USAGE);
  let fallbackCalls = 0;
  const provider = new LocalAIProvider({
    maxRetries: 0,
    fallback: { async respond() { fallbackCalls += 1; return { message: 'respuesta local', available: true }; } },
    fetch: async () => { throw new TypeError('Failed to fetch'); },
  });
  const result = await conRed(true, () => provider.respond({ tipo: 'charla_libre', message: '¿Qué es la aceleración?' }));
  assert.equal(result.available, true);
  assert.equal(result.source, 'rules');
  assert.equal(result.message, 'respuesta local');
  assert.equal(fallbackCalls, 1);
});

test('si la IA y el tutor local fallan los dos, recién ahí se muestra el error online', async () => {
  setActiveProfile('quota-test-online-error-2');
  removeKey(STORAGE_KEYS.TUTOR_USAGE);
  const provider = new LocalAIProvider({
    maxRetries: 0,
    fallback: { async respond() { return { message: '', available: false }; } },
    fetch: async () => { throw new TypeError('Failed to fetch'); },
  });
  const result = await conRed(true, () => provider.respond({ tipo: 'charla_libre', language: 'es', message: '¿Qué es la aceleración?' }));
  assert.equal(result.available, false);
  assert.match(result.message, /No pude preparar una respuesta/);
});

test('el tutor local no gasta consultas: el límite es de la IA', async () => {
  setActiveProfile('quota-test-offline');
  removeKey(STORAGE_KEYS.TUTOR_USAGE);
  const provider = new LocalAIProvider({
    fallback: { async respond() { return { message: 'Respuesta local.', available: true }; } },
    fetch: async () => { throw new Error('No debe consultar a la IA'); },
  });
  const result = await conRed(false, () => provider.respond({ tipo: 'charla_libre', message: '¿Qué es la velocidad?' }));
  assert.equal(result.source, 'rules');
  assert.equal(result.reason, 'offline');
  assert.equal(result.available, true);
  assert.equal(getTutorQuota().remaining, DAILY_TUTOR_LIMIT);
});

test('cada consulta en la que trabaja la IA gasta una, y la última no corta el chat', async () => {
  setActiveProfile('quota-test-ia');
  removeKey(STORAGE_KEYS.TUTOR_USAGE);
  let enviadas = 0;
  const provider = new LocalAIProvider({ fetch: async () => { enviadas += 1; return Response.json({ text: FICHAS[0].es, fuente: 'motor', fichas: [FICHAS[0].id], justa: true }); } });
  const preguntar = () => conRed(true, () => provider.respond({ tipo: 'charla_libre', language: 'es', message: FUERA_DEL_BANCO }));
  const primera = await preguntar();
  assert.equal(primera.reason, 'found-by-ai');
  assert.equal(primera.remaining, DAILY_TUTOR_LIMIT - 1);
  while (getTutorQuota().remaining > 0) recordTutorQuery();
  const sinConsultas = await preguntar();
  assert.equal(enviadas, 1, 'sin consultas no se llama a la IA');
  assert.equal(sinConsultas.available, true, 'pero el tutor local sigue contestando');
  assert.equal(sinConsultas.reason, 'daily-limit');
  setActiveProfile(null);
});

test('las respuestas del cuestionario no consumen el límite diario del chat libre', async () => {
  setActiveProfile('quota-test-unlimited-quiz');
  removeKey(STORAGE_KEYS.TUTOR_USAGE);
  for (let index = 0; index < DAILY_TUTOR_LIMIT; index += 1) recordTutorQuery();
  const provider = new LocalAIProvider({
    fallback: { async respond() { return { message: 'Respuesta del cuestionario', available: true }; } },
    fetch: async () => { throw new Error('No debe consultar a la IA'); },
  });
  const result = await conRed(false, () => provider.respond({
    tipo: 'evaluacion_cuestionario',
    message: '¿Por qué cambia la velocidad vertical?',
    esCorrecta: true,
  }));

  assert.equal(result.available, true);
  assert.equal(result.message, 'Respuesta del cuestionario');
  assert.equal(getTutorQuota().remaining, 0);
  setActiveProfile(null);
});
