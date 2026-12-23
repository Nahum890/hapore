import { sanitizeMarkup } from '../utils/validation.js';
import RuleTutorProvider from './RuleTutorProvider.js';
import { contarLectura, fichasQueExisten, mismoProblema, mostrarFichas } from './revision.js';
import { responderConcepto } from './motor/conceptos.js';
import { evaluateQuizContext } from './quizEngine.js';
import { getTutorQuota, recordTutorQuery } from './tutorQuota.js';
import { hasOnlineConsent, getOnlineConsent } from './onlineConsent.js';
import { getCloudSession, isCloudConfigured } from '../cloud/cloudClient.js';

const RETRY_STATUS = new Set([408, 429, 500, 502, 503, 504]);
// Vacío = mismo servidor que la app (PWA o APK tipo TWA publicado en HTTPS).
// Si la app se empaqueta con los archivos dentro del APK (Capacitor), definí
// VITE_API_BASE_URL=https://tu-app.vercel.app para llegar al /api/chat público.
// Acceso directo (sin "?."): así Vite reemplaza solo esta variable. Con
// `import.meta.env?.X` o `import.meta.env` suelto, Vite metía en el bundle
// TODAS las VITE_* (en Vercel: autor del commit, rama, id del repo...).
const API_BASE = (() => { try { return String(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, ''); } catch { return ''; } })();
const MAX_WAIT_MS = 24_000;
const aborted = () => new DOMException('Tiempo de espera agotado', 'AbortError');
const safeText = (value, limit) => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, limit);
function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(aborted()); return; }
    const cancel = () => { clearTimeout(timer); reject(aborted()); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', cancel); resolve(); }, ms);
    signal.addEventListener('abort', cancel, { once: true });
  });
}
const IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp);base64,([a-z0-9+/=]+)$/i;

/** Valida y separa un data URL de imagen en { mimeType, data } para
 * mandarlo a la IA (contenido multimodal). Devuelve null si no es válido
 * o si pesa más de lo razonable para una consulta (~900 KB en base64). */
export function normalizeChatImage(image) {
  const dataUrl = typeof image === 'string' ? image : image?.dataUrl;
  const match = IMAGE_DATA_URL.exec(String(dataUrl ?? ''));
  if (!match || match[2].length > 900_000) return null;
  return { mimeType: `image/${match[1].toLowerCase()}`, data: match[2] };
}

const esPersonal = texto => responderConcepto(String(texto ?? ''))?.clase === 'cuidado';
/** Lo que alguien contó de su vida, y lo que se le contestó, no sale del aparato. */
function sinLoPersonal(history) {
  const quedan = [];
  let salta = false;
  for (const item of Array.isArray(history) ? history : []) {
    const tutor = item?.role === 'tutor' || item?.role === 'assistant';
    if (!tutor) salta = esPersonal(item?.text);
    if (!salta) quedan.push(item);
  }
  return quedan;
}

/** Al servidor viaja solo la pregunta, el idioma y los últimos mensajes. */
export function buildChatPayload(context = {}) {
  const message = safeText(context.message ?? '', 1600);
  const image = normalizeChatImage(context.image);
  const history = sinLoPersonal(context.history).slice(-4).map(item => ({
    role: item?.role === 'tutor' || item?.role === 'assistant' ? 'tutor' : 'alumno',
    text: safeText(item?.text, 400),
  })).filter(item => item.text);
  return {
    message,
    ...(image ? { image } : {}),
    context: {
      message,
      language: context.language === 'es' ? 'es' : 'gn-jopara',
      tipo: 'charla_libre',
      history,
    },
  };
}

/* ---------- Lo que se le dice al estudiante cuando no hay respuesta ---------- */

const AVISOS = {
  'offline-image': ['Para leer la foto del ejercicio necesitás conexión a internet. Guardala y probá cuando tengas señal; mientras tanto podés escribir el enunciado.', 'Ta’ãnga ejercicio-gua rehecha hag̃ua tekotevẽ internet. Eñongatu ha eñeha’ã jey oĩ jave conexión; upe mboyve ikatu ehai pe enunciado.'],
  'consent-required-image': ['Para leer una foto hace falta la ayuda en línea. Podés activarla en tu perfil, o escribir el enunciado y lo vemos acá.', 'Ta’ãnga oñemoñe’ẽ hag̃ua oñeikotevẽ ayuda en línea. Ikatu remyandy nde perfil-pe, térã ehai enunciado ha jahecha ko’ápe.'],
  'account-required-image': ['Para leer una foto hace falta entrar con tu cuenta. Mientras tanto podés escribir el enunciado y lo vemos acá.', 'Ta’ãnga oñemoñe’ẽ hag̃ua eikeva’erã nde cuenta reheve. Upe aja ikatu ehai enunciado ha jahecha ko’ápe.'],
  'daily-limit': ['Ya usaste las 15 consultas de hoy a la IA, así que no puedo leer la foto. Escribime el enunciado y lo vemos igual.', 'Reipurupáma umi 15 consulta ko árape g̃uarã IA-pe, upévare ndaikatúi amoñe’ẽ ta’ãnga. Ehai chéve enunciado ha jahecha.'],
  'online-unavailable-image': ['No pude leer la foto ahora. Probá de nuevo en un rato o escribime el enunciado y lo vemos.', 'Ndaikatúi amoñe’ẽ ta’ãnga ko’ág̃a. Eñeha’ã jey sapy’ami rire térã ehai chéve enunciado ha jahecha.'],
  nada: ['No pude preparar una respuesta. Probá de nuevo o escribí la pregunta de otra forma.', 'Ndaikatúi ambosako’i ñembohovái. Eñeha’ã jey térã ehai nde porandu ambue hendáicha.'],
};
const aviso = (clave, context) => AVISOS[clave][context.language === 'es' ? 0 : 1];
const sinVerificar = () => Object.assign(new Error('La respuesta no pasó la revisión'), { codigo: 'sin-verificar' });
/** Por qué contestó el tutor del aparato, para la etiqueta del mensaje. */
const motivoDe = error => (error?.codigo === 'sin-cuenta' || error?.status === 401 || error?.status === 403 ? 'account-required'
  : error?.codigo === 'sin-verificar' ? 'unverified'
    : error?.status === 429 ? 'rate-limited'
      : error?.name === 'AbortError' || error?.status === 504 ? 'timeout' : 'online-fallback');
// La IA llegó a trabajar aunque su respuesta no sirva: el servidor descontó una consulta.
const seGasto = error => ['unverified', 'timeout'].includes(motivoDe(error)) || error?.status === 502;

/**
 * El tutor de la app. Primero contesta lo que está comprobado en el aparato (el
 * motor de cálculo y las fichas revisadas): sin internet y sin gastar consultas.
 * Solo lo que queda va a la IA, y lo que vuelve se revisa antes de mostrarse. Si
 * no hay conexión o permiso, o la respuesta no pasa la revisión, contesta el
 * tutor del aparato con el material de la app.
 */
export default class LocalAIProvider {
  constructor(options = {}) {
    this.id = 'ia';
    this.options = options;
    this.fallback = options.fallback ?? new RuleTutorProvider(options);
    // Un poco más que el servidor: así llega su motivo y no un corte de la app.
    this.timeoutMs = Math.min(MAX_WAIT_MS, Math.max(1, Number(options.timeoutMs) || 22_000));
    // Every server attempt consumes quota, so production falls back locally
    // instead of resending a billable query by default.
    this.maxRetries = Math.min(1, Math.max(0, Math.floor(options.maxRetries ?? 0)));
    this.retryDelayMs = Math.max(1, options.retryDelayMs ?? 150);
    this.fetch = options.fetch ?? ((...args) => fetch(...args));
  }
  notify(callback, text, source) {
    if (typeof callback !== 'function') return;
    try { callback(sanitizeMarkup(text), source); } catch { /* A UI callback cannot break fallback. */ }
  }
  /** Una consulta al servidor. Devuelve { text, fuente } y, si trabajó la IA, { lectura } o { fichas, justa }. */
  async online(payload, signal) {
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (isCloudConfigured()) {
      const session = await getCloudSession();
      // Sin cuenta el servidor no contesta: no hace falta mandarle la pregunta.
      if (!session?.accessToken) throw Object.assign(new Error('Hace falta una cuenta'), { codigo: 'sin-cuenta' });
      headers.Authorization = `Bearer ${session.accessToken}`;
    }
    for (let attempt = 0; ; attempt += 1) {
      if (signal.aborted) throw aborted();
      try {
        const response = await this.fetch(`${API_BASE}/api/chat`, { method: 'POST', signal, headers, body: JSON.stringify(payload) });
        if (!response.ok) {
          const detalle = await response.json().catch(() => null);
          throw Object.assign(new Error('Servicio de IA no disponible'), { status: response.status, codigo: detalle?.codigo, retryable: RETRY_STATUS.has(response.status) });
        }
        const data = await response.json();
        if (typeof data?.text !== 'string' || !data.text.trim()) throw new Error('Respuesta de IA vacía');
        return data;
      } catch (error) {
        if (signal.aborted || attempt >= this.maxRetries || !(error.retryable || error instanceof TypeError)) throw error;
        await wait(this.retryDelayMs * 2 ** attempt, signal);
      }
    }
  }
  /**
   * La segunda puerta: de lo que hizo la IA solo se usa qué fichas eligió o qué
   * enunciado leyó. El texto lo arma este aparato, con sus fichas y su motor; el
   * que venga del servidor no se muestra.
   */
  comprobar(data, payload) {
    const { context } = payload, source = ['nvidia', 'gemini'].includes(data.fuente) ? data.fuente : 'ia';
    if (data.fichas) {
      const ids = fichasQueExisten(data.fichas);
      if (!ids.length) throw sinVerificar();
      return { message: mostrarFichas(ids, data.justa === true, context.language), widget: { type: 'topic', ficha: ids[0] }, source: 'rules', reason: 'found-by-ai' };
    }
    if (data.fuente === 'motor') return { message: sanitizeMarkup(data.text), source: 'rules', reason: 'verified', gastada: data.gastada === true };
    if (payload.image || data.lectura) {
      const dicho = [...context.history.filter(x => x.role !== 'tutor').map(x => x.text), context.message].join(' . ');
      const agrega = payload.image ? [] : mismoProblema(dicho, data.lectura.enunciado);
      if (!agrega) throw sinVerificar();
      const contado = contarLectura({ ...data.lectura, origen: payload.image ? 'foto' : 'mensaje', agrega }, context.language);
      return { message: sanitizeMarkup(contado.message), widget: contado.widget, source, reason: 'read-by-ai' };
    }
    throw sinVerificar();
  }
  entregar(local, context, onToken, reason, quota = getTutorQuota()) {
    const text = typeof local === 'string' ? local : local?.message;
    if (typeof text !== 'string' || !text.trim()) throw new Error('Respuesta local vacía');
    const { esHint, joparaHint, subHint, followUp, knowledgeType, socratic, widget = null } = typeof local === 'object' && local ? local : {};
    const result = {
      esHint, joparaHint, subHint, followUp, knowledgeType, socratic, widget,
      // Cuando pregunta, saluda o acompaña no hay nada «comprobado» que anunciar.
      message: sanitizeMarkup(text), source: 'rules', available: true, reason, ...(local?.sinSello && reason === 'verified' ? { sinSello: true } : {}), ...quota,
      ...(context.tipo === 'evaluacion_cuestionario' ? evaluateQuizContext(context) : {}),
    };
    this.notify(onToken, result.message, result.source);
    return result;
  }
  async respond(context = {}) {
    if (context.type === 'welcome' || context.type === 'section') return this.fallback.respond(context);
    const onToken = context.onToken ?? this.options.onToken, esCharla = context.tipo === 'charla_libre';
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false, quota = getTutorQuota();
    const sinRespuesta = (clave, reason) => ({ message: aviso(clave, context), source: null, available: false, reason, ...getTutorQuota() });

    // Leer una foto necesita la IA: el tutor del aparato no interpreta imágenes,
    // y se avisa en vez de contestar a partir de palabras sueltas.
    if (context.image && !esPersonal(context.message)) {
      const falta = offline ? 'offline-image' : !hasOnlineConsent() ? 'consent-required-image' : quota.remaining <= 0 ? 'daily-limit' : null;
      if (falta) return sinRespuesta(falta, falta);
    }
    // El tutor del aparato contesta una sola vez: si está comprobado, sale ya; si
    // no, queda listo por si la IA no puede.
    let local = null;
    const delAparato = async reason => {
      local ??= await this.fallback.respond(context);
      return this.entregar(local, context, onToken, local?.seguro ? 'verified' : reason);
    };
    try {
      if (esCharla && (!context.image || esPersonal(context.message))) {
        local = await this.fallback.respond(context);
        if (local?.seguro && !local.releer) return this.entregar(local, context, onToken, 'verified');
      }
      // Pistas, correcciones y cuestionario salen siempre del material revisado.
      if (!esCharla && !context.image) return await delAparato('verified');
      const motivo = offline ? 'offline' : !hasOnlineConsent() ? (getOnlineConsent() === 'local' ? 'local-only' : 'consent-required') : quota.remaining <= 0 ? 'daily-limit' : null;
      if (motivo) return await delAparato(motivo);
    } catch {
      return sinRespuesta('nada', offline ? 'offline-unavailable' : 'local-unavailable');
    }

    const controller = new AbortController(), payload = buildChatPayload(context);
    let timer;
    const deadline = new Promise((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(aborted()); }, this.timeoutMs); });
    try {
      const { gastada, ...respuesta } = this.comprobar(await Promise.race([this.online(payload, controller.signal), deadline]), payload);
      this.notify(onToken, respuesta.message, respuesta.source);
      return { ...respuesta, available: true, ...(respuesta.reason !== 'verified' || gastada ? recordTutorQuery() : getTutorQuota()) };
    } catch (error) {
      controller.abort();
      const reason = motivoDe(error);
      if (seGasto(error)) recordTutorQuery();
      if (context.image) return sinRespuesta(reason === 'account-required' ? 'account-required-image' : 'online-unavailable-image', reason === 'account-required' ? 'account-required-image' : 'online-unavailable');
      try { return await delAparato(reason); } catch { return sinRespuesta('nada', 'online-unavailable'); }
    } finally {
      clearTimeout(timer);
    }
  }
}
