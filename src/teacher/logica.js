// Lógica de las pantallas del docente (sin React): qué toca hoy, qué ya se dio en
// este aparato, cómo va el grupo y dónde conviene dar una mano. Nunca ordena a
// estudiantes entre sí ni calcula notas.
import { ROUTE_IDS, contentById, nextContentId, resolveContentId } from '../curriculum/route.js';
import { pickLang } from '../i18n/pickLang.js';
import { aggregateClassDifficulties } from '../pedagogy/errorSummary.js';
import { topicStats } from '../pedagogy/progression.js';
import { formatRoute } from '../utils/appRoute.js';
import { planDe } from './planes.js';

export const FORMAS = ['proyector', 'papel', 'casa'];

/* ---------- Actividades dadas (registro de este aparato) ---------- */

/** Deja solo entradas completas: { key, contentId, way, at }. */
export function limpiarRegistro(lista) {
  return (Array.isArray(lista) ? lista : [])
    .filter(item => item && typeof item.key === 'string' && resolveContentId(item.contentId) && FORMAS.includes(item.way))
    .map(item => ({ key: item.key, contentId: resolveContentId(item.contentId), way: item.way, at: String(item.at ?? '') }));
}

export function marcarDada(registro, { contentId, way, at = new Date().toISOString(), key = `d-${at}-${Math.random().toString(36).slice(2, 7)}` }) {
  return limpiarRegistro([...registro, { key, contentId, way, at }]);
}

export const deshacer = (registro, key) => registro.filter(item => item.key !== key);

// En la lista, la última entrada es la marcada más tarde; `at` desempata si vino desordenada.
const porFecha = lista => [...lista].map((item, orden) => ({ item, orden }))
  .sort((a, b) => a.item.at.localeCompare(b.item.at) || a.orden - b.orden)
  .map(({ item }) => item);

export const ultimaDada = registro => porFecha(registro).at(-1) ?? null;

/** Actividades dadas: el mismo contenido el mismo día (p. ej. a varias secciones) cuenta una vez. */
export const actividadesDadas = registro => new Set(registro.map(item => `${item.contentId}:${new Date(item.at || 0).toDateString()}`)).size;

/** La última vez que se dio ese contenido, o null. */
export const dadaEn = (registro, contentId) => porFecha(registro.filter(item => item.contentId === contentId)).at(-1) ?? null;

/**
 * Qué conviene dar: el que sigue al último que se marcó como dado. Sin nada
 * marcado, el primero; si ya se dio el último del recorrido, el primero que
 * falte (o el mismo si no falta ninguno).
 */
export function sugerido(registro) {
  const ultima = ultimaDada(registro);
  if (!ultima) return ROUTE_IDS[0];
  return nextContentId(ultima.contentId)
    ?? ROUTE_IDS.find(id => !registro.some(item => item.contentId === id))
    ?? ultima.contentId;
}

/**
 * Por qué `sugerido` elige ese: es el 'primero', el que 'sigue' al último dado,
 * el primero que 'falta' o, si ya se dieron 'todos', el último.
 */
export function porqueSugerido(registro) {
  const anterior = ultimaDada(registro)?.contentId ?? null;
  if (!anterior) return { motivo: 'primero', anterior };
  if (nextContentId(anterior)) return { motivo: 'sigue', anterior };
  return { motivo: ROUTE_IDS.some(id => !registro.some(item => item.contentId === id)) ? 'falta' : 'todos', anterior };
}

/* ---------- Aviso para casa ---------- */

const APP_PUBLICA = 'https://pyfisia.vercel.app';

/**
 * Enlace a un contenido que abre en el celular de quien lo recibe, con o sin
 * cuenta. La app vive en /demo («/» es la portada). Desde el APK o una prueba
 * en la compu (localhost, sin https) se usa la dirección pública.
 */
export function enlaceDeContenido(contentId, ubicacion) {
  const sirve = ubicacion?.protocol === 'https:' && ubicacion.hostname !== 'localhost';
  return `${sirve ? ubicacion.origin : APP_PUBLICA}/demo${formatRoute({ page: 'camino', id: contentId })}`;
}

/** El aviso para el grupo, que se entiende solo: pregunta, qué hacer en casa y enlace. */
export function avisoParaCasa(contentId, { t, language, ubicacion }) {
  const content = contentById(contentId);
  return [
    t('te.aviso.titulo', { nombre: pickLang(content.short, language) }),
    pickLang(content.question, language),
    // En cada plan, el segundo paso de «casa» es lo que hacen en casa.
    pickLang(planDe(contentId).casa[1], language),
    t('te.aviso.hacer'),
    enlaceDeContenido(contentId, ubicacion),
  ].join('\n');
}

/* ---------- El grupo ---------- */

// Los ejercicios del banco de tiro parabólico suben por concepto, no por contenido.
const CONCEPTOS_DE_TIRO = new Set(['componentes', 'tiempo', 'altura', 'alcance', 'angulos']);
const CONTENIDO_DE_TIRO = 'movimiento-parabolico';

const numero = value => (Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0);

/** { [contentId]: { intentos, aciertos } } a partir de topic_stats. */
export function practicaPorContenido(estadisticas) {
  const total = {};
  for (const [clave, valor] of Object.entries(estadisticas ?? {})) {
    const id = CONCEPTOS_DE_TIRO.has(clave) ? CONTENIDO_DE_TIRO : resolveContentId(clave);
    const intentos = numero(valor?.attempts);
    if (!id || !intentos) continue;
    total[id] ??= { intentos: 0, aciertos: 0 };
    total[id].intentos += intentos;
    total[id].aciertos += Math.min(intentos, numero(valor?.correct));
  }
  return total;
}

/**
 * Práctica a partir del registro de intentos de este aparato (grupo sin nube):
 * los ejercicios del recorrido cuentan por contenido; los demás, como topicStats.
 */
export function practicaDeRegistro(registro, exercises) {
  const porContenido = {};
  const resto = [];
  for (const entry of registro) {
    const id = resolveContentId(entry?.expectedConcept);
    if (!id) { resto.push(entry); continue; }
    porContenido[id] ??= { attempts: 0, correct: 0 };
    porContenido[id].attempts += 1;
    if (entry.correct) porContenido[id].correct += 1;
  }
  return { ...topicStats(resto, exercises), ...porContenido };
}

/** Lo mismo para las banderitas del docente (y las de tiro parabólico). */
export function practicaPorBandera(estadisticas) {
  const total = {};
  for (const [clave, valor] of Object.entries(estadisticas ?? {})) {
    const intentos = numero(valor?.attempts);
    if (resolveContentId(clave) || !intentos) continue;
    total[clave] = { intentos, aciertos: Math.min(intentos, numero(valor?.correct)) };
  }
  return total;
}

/** Probó varias veces y le salió menos de la mitad: conviene repasarlo juntos. */
export const cuestaTodavia = practica => Boolean(practica) && practica.intentos >= 2 && practica.aciertos * 2 < practica.intentos;

/**
 * Fila de class_members (o del mismo formato) → estudiante para la lista.
 * `estado`: 'sin-datos' (nunca subió nada), 'sin-actividad' (subió, pero no
 * hizo nada todavía) o 'activo'.
 */
export function estudianteDe(miembro) {
  const practica = practicaPorContenido(miembro.topic_stats ?? miembro.topicStats);
  const banderas = practicaPorBandera(miembro.topic_stats ?? miembro.topicStats);
  const intentos = numero(miembro.attempts);
  const tarjetas = numero(miembro.cards_consolidated);
  const resueltos = numero(miembro.solved);
  const activo = intentos > 0 || tarjetas > 0 || resueltos > 0 || Object.keys(practica).length > 0;
  const subio = miembro.local || Boolean(miembro.last_sync);
  return {
    id: miembro.student_id ?? miembro.id,
    nombre: String(miembro.display_name ?? miembro.name ?? '').trim(),
    avatar: miembro.avatar ?? null,
    phone: miembro.phone ?? '',
    email: miembro.email ?? '',
    ultimaSubida: miembro.last_sync ?? null,
    intentos, resueltos, tarjetas, practica, banderas,
    repasar: [...ROUTE_IDS.filter(id => cuestaTodavia(practica[id])), ...Object.keys(banderas).filter(clave => cuestaTodavia(banderas[clave]))],
    ultimos: miembro.ultimos ?? [],
    estado: activo ? 'activo' : subio ? 'sin-actividad' : 'sin-datos',
  };
}

/** Por código o nombre, en orden alfabético (03-A-2 antes que 03-A-10). */
export const porNombre = estudiantes => [...estudiantes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true, sensitivity: 'base' }));

/** Cuántos practicaron cada contenido, sobre quienes ya mandaron datos. */
export function avanceDelGrupo(estudiantes) {
  const conDatos = estudiantes.filter(item => item.estado !== 'sin-datos').length;
  const porContenido = Object.fromEntries(ROUTE_IDS.map(id => [id, estudiantes.filter(item => item.practica[id]).length]));
  return { conDatos, porContenido, hayPorContenido: ROUTE_IDS.some(id => porContenido[id] > 0) };
}

/** Estado de una parada de la línea para el grupo. */
export const estadoDeParada = (practicaron, conDatos) => (!practicaron ? 'nuevo' : practicaron >= conDatos ? 'hecho' : 'en-curso');

/** Por banderita: cuántos la practicaron y a cuántos les cuesta. */
export function banderasDelGrupo(estudiantes) {
  const total = {};
  for (const persona of estudiantes) {
    for (const [clave, practica] of Object.entries(persona.banderas)) {
      total[clave] ??= { practicaron: 0, cuesta: 0 };
      total[clave].practicaron += 1;
      if (cuestaTodavia(practica)) total[clave].cuesta += 1;
    }
  }
  return total;
}

export const MINIMO_ACTIVOS = 3;
const MINIMO_REPETIDO = 2;

/**
 * Dificultades que se repiten en el grupo, sin nombres: errores conocidos (solo
 * de tiro parabólico) y contenidos donde a varios no les salieron los
 * ejercicios. Con menos de 3 estudiantes activos no se muestra nada.
 */
export function dondeAyudar(miembros) {
  const estudiantes = miembros.map(estudianteDe);
  const activos = estudiantes.filter(item => item.estado === 'activo').length;
  if (activos < MINIMO_ACTIVOS) return { activos, listo: false, errores: [], contenidos: [] };
  const errores = aggregateClassDifficulties(miembros).challenges.map(item => ({ key: item.key, cantidad: item.count, contentId: CONTENIDO_DE_TIRO }));
  const contenidos = ROUTE_IDS
    .map(contentId => ({
      contentId,
      cantidad: estudiantes.filter(item => cuestaTodavia(item.practica[contentId])).length,
    }))
    .filter(item => item.cantidad >= MINIMO_REPETIDO)
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 3);
  return { activos, listo: true, errores, contenidos };
}

/* ---------- Grupo sin internet ---------- */

/** Copia de las clases para mostrar sin señal: sin teléfonos ni correos. */
export function copiaSinContacto(clases) {
  return (clases ?? []).map(clase => ({
    id: clase.id,
    code: clase.code,
    title: clase.title,
    class_members: (clase.class_members ?? []).map(miembro => {
      const resto = { ...miembro };
      delete resto.phone;
      delete resto.email;
      return resto;
    }),
  }));
}
