// «Probar sin cuenta»: una sesión de invitado, solo en este aparato. No crea
// ninguna cuenta ni manda datos a la nube. Su avance vive en un perfil propio
// (utils/storage.js) y se puede borrar o llevar a una cuenta nueva.
const GUEST_KEY = 'pyfis:guest';
const PROFILE_PREFIX = 'guarania:profile:';
const GUEST_IDS = { alumno: 'invitado', maestro: 'invitado-docente' };

/** Perfil del invitado con ese rol (todo lo suyo se guarda bajo este id). */
export const guestProfileId = role => GUEST_IDS[role] ?? null;
/** Un invitado nunca manda nada a la nube: lo preguntan la cola y el cliente de la nube. */
export const isGuestProfile = id => Object.values(GUEST_IDS).includes(id);

// Lo que tiene sentido llevar a la cuenta nueva. Las sesiones de la nube y el
// consentimiento de la ayuda en línea no se copian: se deciden en cada cuenta.
const KEEP = [
  'pyfis:steps', 'pyfis:practiceDays', 'pyfis:lastContent',
  'guarania:confidence', 'guarania:currentExercise', 'guarania:attempts', 'guarania:attemptLog',
  'guarania:flashcardState', 'guarania:completed', 'guarania:xp', 'guarania:quizRewarded', 'guarania_chat_history',
  // Docente: clases armadas, tarjetas, banderitas, actividades y qué contenidos ya dio.
  'guarania:lessons', 'guarania:customFlashcards', 'guarania:exerciseFlags', 'guarania:teacherActivities',
  'pyfis:teacherTopics', 'pyfis:teacherGiven', 'pyfis:myTopics', 'pyfis:course', 'pyfis:lastTopic', 'guarania:pdfOptions',
];

const store = () => globalThis.localStorage;
const prefixFor = role => `${PROFILE_PREFIX}${GUEST_IDS[role]}:`;

function keysWith(prefix) {
  const keys = [];
  for (let index = 0; index < store().length; index += 1) {
    const key = store().key(index);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  return keys;
}

const guestUser = role => ({ id: GUEST_IDS[role], name: '', username: '', role, phone: '', email: '', avatar: null, cloud: false, guest: true });

/** El invitado actual de este aparato, o null. */
export function getGuest() {
  try {
    const role = JSON.parse(store().getItem(GUEST_KEY) ?? 'null')?.role;
    return GUEST_IDS[role] ? guestUser(role) : null;
  } catch { return null; }
}

export function startGuest(role = 'alumno') {
  const safeRole = GUEST_IDS[role] ? role : 'alumno';
  try { store().setItem(GUEST_KEY, JSON.stringify({ role: safeRole })); } catch { /* sin almacenamiento, dura lo que dure la página */ }
  return guestUser(safeRole);
}

/** Sale del modo invitado. Con `erase` borra también lo que hizo. */
export function endGuest({ erase = false } = {}) {
  try {
    store().removeItem(GUEST_KEY);
    if (erase) for (const role of Object.keys(GUEST_IDS)) keysWith(prefixFor(role)).forEach(key => store().removeItem(key));
  } catch { /* nada guardado que borrar */ }
}

/**
 * Pasa lo del invitado a la cuenta que acaba de crear, sin pisar nada. Lo del
 * invitado se borra solo si la copia entró completa, y solo ese rol: en un
 * aparato compartido, la otra prueba puede ser de otra persona.
 */
export function moveGuestProgress(accountId, role = 'alumno') {
  if (!accountId || !GUEST_IDS[role]) return;
  try {
    for (const key of KEEP) {
      const value = store().getItem(prefixFor(role) + key);
      const target = `${PROFILE_PREFIX}${accountId}:${key}`;
      if (value !== null && store().getItem(target) === null) store().setItem(target, value);
    }
    keysWith(prefixFor(role)).forEach(key => store().removeItem(key));
  } catch { /* sin lugar: la cuenta arranca de cero y lo del invitado queda donde estaba */ }
  endGuest();
}
