import { rpc, rest, isCloudConfigured } from './cloudClient.js';
import { getActiveProfile, readJSON, writeJSON, writeJSONForProfile, removeKey } from '../utils/storage.js';
import { topicStats } from '../pedagogy/progression.js';
import { withFlags } from '../pedagogy/flags.js';
import { exercises as catalogExercises } from '../data/catalogs.js';
import { summarizeErrorCounts } from '../pedagogy/errorSummary.js';
import { sanitizeClassContent } from './classContent.js';
import { esLoMismo, juntarAvance } from './progressMerge.js';

// Paquete de clase que descarga el alumno: queda en su perfil local para
// practicar sin internet. Pendiente de subida: la última foto del avance que
// todavía no llegó a la nube (se reintenta al volver la conexión).
const PACKAGE_KEY = 'guarania:classPackage';
const PENDING_KEY = 'guarania:cloudPendingProgress';
// Lo de este aparato la última vez que llegó a la nube (ver progressMerge.js).
const SENT_KEY = 'guarania:cloudSentProgress';

export const CLOUD_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

export function normalizeCloudCode(text) {
  return String(text ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Contenido que el docente comparte. Las tarjetas y ejercicios viajan
 * completos para que el alumno los tenga aunque no existan en su navegador. */
export function buildClassContent({ config, cards, exercises, flags = null }) {
  return {
    version: 1,
    // Banderitas del docente: con esto el progreso del alumno se agrupa igual
    // que en el panel del docente (temas y banderas propias).
    ...(flags ? { flags: { defs: flags.defs ?? [], byExercise: flags.byExercise ?? {} } } : {}),
    config: {
      subtemas: config.subtemas, ejercicios: Number(config.ejercicios), flashcards: cards.length,
      // Temas del plan MEC que eligió el docente (ids de src/curriculum/topics).
      ...(Array.isArray(config.topics) && config.topics.length
        ? { topics: config.topics.filter(id => typeof id === 'string' && id.length <= 40).slice(0, 60) } : {}),
    },
    cards: cards.map(card => ({
      id: card.id, topic: card.topic ?? 'Movimiento Parabólico', frente_es: card.frente_es ?? card.front ?? '',
      dorso_concepto: card.dorso_concepto ?? card.back ?? '', formula: card.formula ?? '', ...(card.custom ? { custom: true } : {}),
    })),
    exercises,
  };
}

export async function createCloudClass({ title, teacherName, teacherAvatar, teacherPhone, teacherEmail, content }) {
  const rows = await rpc('create_class', {
    p_title: title, p_teacher_name: teacherName, p_teacher_avatar: teacherAvatar ?? null,
    p_teacher_phone: teacherPhone ?? null, p_teacher_email: teacherEmail ?? null, p_content: content,
  });
  const row = Array.isArray(rows) ? rows[0] : rows;
  if (!row?.code) throw new Error('La nube no devolvió un código de clase.');
  return row;
}

const MEMBER_COLUMNS = 'student_id,display_name,avatar,attempts,correct,cards_consolidated,last_sync,joined_at,phone,email';
const PANEL_FIELDS = ['solved', 'topic_stats', 'error_summary'];
const isMissingColumn = error => /column|schema cache|PGRST20/i.test(String(error?.message ?? ''));

export async function listTeacherClasses() {
  const query = members => rest(session => `classes?select=id,code,title,created_at,config:content->config,class_members(${members})&teacher_id=eq.${encodeURIComponent(session.userId)}&order=created_at.desc`);
  try {
    return await query(`${MEMBER_COLUMNS},topic_stats,solved,error_summary`);
  } catch (error) {
    if (!isMissingColumn(error)) throw error;
    try {
      return await query(`${MEMBER_COLUMNS},topic_stats,solved`);
    } catch (panelError) {
      if (!isMissingColumn(panelError)) throw panelError;
      try {
        return await query(`${MEMBER_COLUMNS},error_summary`);
      } catch (summaryError) {
        if (!isMissingColumn(summaryError)) throw summaryError;
        return query(MEMBER_COLUMNS);
      }
    }
  }
}

export async function deleteCloudClass(id) {
  await rest(`classes?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// Versión del saneado del contenido: los paquetes guardados antes se revisan
// una vez al leerlos (ver cloud/classContent.js).
const CONTENT_CHECK = 1;

export function getClassPackage() {
  const stored = readJSON(PACKAGE_KEY, null);
  if (!stored || !stored.classId || !stored.content) return null;
  if (stored.contentChecked === CONTENT_CHECK) return stored;
  const checked = { ...stored, content: sanitizeClassContent(stored.content), contentChecked: CONTENT_CHECK };
  writeJSON(PACKAGE_KEY, checked);
  return checked;
}

/** "Descargar clase": se une en la nube y guarda todo para usarlo offline. */
export async function downloadClass({ code, displayName, avatar, phone, email }) {
  const rows = await rpc('join_class', {
    p_code: normalizeCloudCode(code), p_display_name: displayName, p_avatar: avatar ?? null,
    p_phone: phone ?? null, p_email: email ?? null,
  });
  const row = Array.isArray(rows) ? rows[0] : rows;
  // La base devuelve 0 filas (sin error) para un código inexistente: así el
  // intento queda contado para el límite anti fuerza bruta.
  if (!row?.class_id) throw new Error('Código de clase inexistente.');
  const pkg = {
    classId: row.class_id, code: row.code, title: row.title,
    teacherId: row.teacher_id, teacherName: row.teacher_name, teacherAvatar: row.teacher_avatar,
    teacherPhone: row.teacher_phone ?? '', teacherEmail: row.teacher_email ?? '',
    content: sanitizeClassContent(row.content), contentChecked: CONTENT_CHECK, downloadedAt: new Date().toISOString(),
  };
  writeJSON(PACKAGE_KEY, pkg);
  return pkg;
}

/** Docente y alumnos de una clase, con sus contactos. La nube solo responde
 * si quien pregunta es parte de esa clase. */
export async function getClassDirectory(classId) {
  const rows = await rpc('class_directory', { p_class_id: classId });
  return Array.isArray(rows) ? rows : [];
}

/** Copia nombre, foto y contactos del perfil local a todas las clases de la
 * nube donde participa esta cuenta. */
export async function syncMyProfile(user) {
  if (!isCloudConfigured() || !user) return;
  await rpc('sync_my_profile', { p_display_name: user.name, p_avatar: user.avatar ?? null, p_phone: user.phone ?? null, p_email: user.email ?? null });
}

export async function leaveCloudClass() {
  const pkg = getClassPackage();
  removeKey(PACKAGE_KEY);
  removeKey(PENDING_KEY);
  removeKey(SENT_KEY);
  if (!pkg || !isCloudConfigured()) return;
  try {
    await rest(session => `class_members?class_id=eq.${encodeURIComponent(pkg.classId)}&student_id=eq.${encodeURIComponent(session.userId)}`, { method: 'DELETE' });
  } catch {
    // Sin conexión: la clase ya se quitó de este dispositivo; el docente la verá hasta que vuelva a sincronizar.
  }
}

export function progressSnapshot(learning) {
  const log = Array.isArray(learning?.attemptLog) ? learning.attemptLog : [];
  const errorSummary = summarizeErrorCounts(log.slice(-30));
  const cards = learning?.flashcardState && typeof learning.flashcardState === 'object' ? Object.values(learning.flashcardState) : [];
  return {
    // Puntos, nivel y confianza no viajan: el docente no los ve ni los necesita.
    attempts: Math.max(0, Math.floor(Number(learning?.attempts) || 0)),
    correct: log.filter(item => item?.correct).length,
    cards_consolidated: cards.filter(item => item?.consolidated).length,
    // Para el panel docente: ejercicios distintos resueltos y aciertos por tema.
    solved: new Set(log.filter(item => item?.correct && item.exerciseId).map(item => item.exerciseId)).size,
    topic_stats: topicStats(log, withFlags([...catalogExercises, ...(getClassPackage()?.content?.exercises ?? [])], getClassPackage()?.content?.flags?.byExercise ?? {})),
    // Solo se sincronizan categorías conocidas y saturadas en 2; nunca las
    // respuestas escritas ni un historial individual de errores.
    error_summary: Object.fromEntries(Object.entries(errorSummary).map(([key, count]) => [key, Math.min(2, count)])),
  };
}

export function queueProgress(snapshot) {
  const pkg = getClassPackage();
  if (!pkg) return null;
  const pending = { classId: pkg.classId, stats: snapshot, at: new Date().toISOString() };
  writeJSON(PENDING_KEY, pending);
  return pending;
}

export function getPendingProgress() {
  return readJSON(PENDING_KEY, null);
}

/** Lo que ya tiene la clase de este estudiante, quizás desde otro aparato. */
async function readMyRow(path) {
  let lastError;
  for (const columns of ['attempts,correct,cards_consolidated,solved,topic_stats', 'attempts,correct,cards_consolidated']) {
    try {
      const rows = await rest(session => `${path(session)}&select=${columns}`);
      return Array.isArray(rows) ? rows[0] ?? null : null;
    } catch (error) {
      if (error.offline || !isMissingColumn(error)) throw error;
      lastError = error;
    }
  }
  throw lastError;
}

let inFlight = null; // { profile, promise }: dos envíos a la vez contarían dos veces lo mismo.

/** Sube la última foto pendiente. Si no hay conexión, la deja guardada. */
export function flushProgress() {
  const profile = getActiveProfile();
  if (inFlight?.profile === profile) return inFlight.promise;
  const current = { profile, promise: null };
  current.promise = sendPending(profile).finally(() => { if (inFlight === current) inFlight = null; });
  inFlight = current;
  return current.promise;
}

async function sendPending(profile) {
  const pending = getPendingProgress();
  if (!pending || !isCloudConfigured()) return { status: pending ? 'pending' : 'idle' };
  const path = session => `class_members?class_id=eq.${encodeURIComponent(pending.classId)}&student_id=eq.${encodeURIComponent(session.userId)}`;
  const send = stats => rest(path, {
    method: 'PATCH',
    body: { ...stats, last_sync: new Date().toISOString() },
    headers: { Prefer: 'return=minimal' },
  });
  try {
    const row = await readMyRow(path);
    // Si entró otra cuenta mientras tanto, esto se manda cuando vuelva la suya.
    if (getActiveProfile() !== profile) return { status: 'pending' };
    const stored = readJSON(SENT_KEY, null);
    const sent = stored?.classId === pending.classId ? stored : null;
    // Un envío anterior pudo llegar aunque se cortara la respuesta: no se suma otra vez.
    const before = sent?.trying && row && esLoMismo(row, sent.trying.total) ? sent.trying.own : sent?.own ?? null;
    const total = juntarAvance(row, pending.stats, before);
    writeJSON(SENT_KEY, { classId: pending.classId, own: before, trying: { own: pending.stats, total } });
    const candidates = [
      total,
      Object.fromEntries(Object.entries(total).filter(([key]) => key !== 'error_summary')),
      Object.fromEntries(Object.entries(total).filter(([key]) => !PANEL_FIELDS.includes(key))),
    ];
    let lastError;
    for (const stats of candidates) {
      try {
        await send(stats);
        lastError = null;
        break;
      } catch (error) {
        if (error.offline || !isMissingColumn(error)) throw error;
        lastError = error;
      }
    }
    if (lastError) throw lastError;
    writeJSONForProfile(profile, SENT_KEY, { classId: pending.classId, own: pending.stats });
    if (getActiveProfile() !== profile) return { status: 'pending' };
    const newer = getPendingProgress();
    if (newer && newer.at !== pending.at) return sendPending(profile);
    removeKey(PENDING_KEY);
    return { status: 'synced', at: new Date().toISOString() };
  } catch (error) {
    return { status: error.offline ? 'offline' : 'error', error };
  }
}
