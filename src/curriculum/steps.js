// Qué hizo cada estudiante en los 13 contenidos (por perfil, en el dispositivo).
// Solo suma: nada se pierde, nada caduca y no se guarda cuántas veces falló.
import { readJSON, writeJSON } from '../utils/storage.js';
import { ROUTE_IDS, nextContentId, resolveContentId } from './route.js';

/** Los cuatro momentos de un contenido, en cualquier orden. */
export const MOMENTS = ['explora', 'entende', 'practica', 'comproba'];

const KEYS = { steps: 'pyfis:steps', days: 'pyfis:practiceDays', last: 'pyfis:lastContent' };
export const STEPS_EVENT = 'pyfis:steps-changed';

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const allSteps = () => { const value = readJSON(KEYS.steps, {}); return isObject(value) ? value : {}; };

/** { explora: true, entende: false, … } de un contenido. */
export function getSteps(id) {
  const saved = allSteps()[resolveContentId(id)];
  return Object.fromEntries(MOMENTS.map(moment => [moment, Boolean(isObject(saved) && saved[moment])]));
}

const dayKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function rememberToday(now) {
  const days = readJSON(KEYS.days, []);
  const today = dayKey(now);
  const list = Array.isArray(days) ? days : [];
  if (!list.includes(today)) writeJSON(KEYS.days, [...list, today].slice(-120));
}

/** Marca un momento como hecho y anota que hoy practicó. */
export function markStep(id, moment, now = new Date()) {
  const contentId = resolveContentId(id);
  if (!contentId || !MOMENTS.includes(moment)) return getSteps(id);
  const steps = allSteps();
  writeJSON(KEYS.steps, { ...steps, [contentId]: { ...(isObject(steps[contentId]) ? steps[contentId] : {}), [moment]: now.toISOString() } });
  rememberToday(now);
  globalThis.window?.dispatchEvent?.(new CustomEvent(STEPS_EVENT, { detail: { id: contentId, moment } }));
  return getSteps(contentId);
}

/**
 * 'nuevo' | 'en-curso' | 'hecho'. Se da por hecho al terminar Comprobá o al
 * pasar por tres de los cuatro momentos: no se exige completar todo.
 */
export function contentState(id) {
  const steps = getSteps(id);
  const count = MOMENTS.filter(moment => steps[moment]).length;
  if (steps.comproba || count >= 3) return 'hecho';
  return count > 0 ? 'en-curso' : 'nuevo';
}

export const getLastContent = () => resolveContentId(readJSON(KEYS.last, null));
export const setLastContent = id => { const contentId = resolveContentId(id); if (contentId) writeJSON(KEYS.last, contentId); };

export const hasStarted = () => Boolean(getLastContent()) || ROUTE_IDS.some(id => contentState(id) !== 'nuevo');

/** Con qué conviene seguir: lo último abierto si quedó a medias; si no, lo que viene. */
export function suggestedContent() {
  const last = getLastContent();
  if (last && contentState(last) !== 'hecho') return last;
  if (last) {
    for (let id = nextContentId(last); id; id = nextContentId(id)) if (contentState(id) !== 'hecho') return id;
  }
  return ROUTE_IDS.find(id => contentState(id) !== 'hecho') ?? ROUTE_IDS[0];
}

/** Primer momento sin hacer de un contenido (para el botón «Seguir»). */
export function nextMoment(id) {
  const steps = getSteps(id);
  return MOMENTS.find(moment => !steps[moment]) ?? 'explora';
}

export const doneCount = () => ROUTE_IDS.filter(id => contentState(id) === 'hecho').length;

/** Días distintos que practicó en la semana actual (lunes a domingo). */
export function daysThisWeek(now = new Date()) {
  const days = readJSON(KEYS.days, []);
  if (!Array.isArray(days)) return 0;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, index) => dayKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index)));
  return week.filter(day => days.includes(day)).length;
}
