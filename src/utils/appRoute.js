// Ruta de la app guardada en el hash de la dirección (por ejemplo
// /demo#/camino/mru/practica). Así "atrás" del navegador y del teléfono vuelve
// a la pantalla anterior, recargar no manda al inicio y se puede compartir el
// enlace a un contenido. Funciona igual en Vercel, en la PWA y en el APK.
//
// parseRoute devuelve { page, id, moment }:
//   page   → una de PAGES
//   id     → contenido (camino, biblioteca, proyectar) o herramienta (crear,
//            grupo, mochila)
//   moment → explora | caso | entende | practica | comproba (solo en camino)
import { resolveContentId } from '../curriculum/route.js';

export const PAGES = [
  // Antes de entrar
  'bienvenida', 'entrar', 'probar',
  // Estudiante
  'camino', 'mochila', 'clase',
  // Docente
  'hoy', 'grupo', 'biblioteca', 'crear', 'proyectar', 'mensajes',
  // Las dos partes
  'ayuda', 'perfil', 'sin-internet', 'guia', 'piloto', 'datos', 'acerca',
];
/** Se pueden abrir sin haber entrado. */
export const OPEN_PAGES = ['bienvenida', 'entrar', 'probar', 'sin-internet', 'guia', 'piloto', 'datos', 'acerca'];
export const MOMENT_VIEWS = ['explora', 'caso', 'entende', 'practica', 'comproba'];
export const TEACHER_PAGES = ['hoy', 'grupo', 'biblioteca', 'crear', 'proyectar', 'mensajes'];
export const STUDENT_PAGES = ['camino', 'mochila', 'clase'];

const WITH_CONTENT = new Set(['camino', 'biblioteca', 'proyectar']);
const WITH_TOOL = new Set(['crear', 'grupo', 'mochila']);
const TOOL_ID = /^[a-z-]{1,24}$/;

// Enlaces de la versión anterior (/demo#/temas/mru/practicar, …).
const OLD_PAGES = { inicio: null, temas: 'camino', repasar: 'mochila', tutor: 'ayuda', aula: null };
const OLD_MOMENTS = { aprender: 'entende', simulador: 'explora', practicar: 'practica', preguntas: 'comproba' };

const route = (page, id = null, moment = null) => ({ page, id, moment });

export const homeRoute = role => route(role === 'maestro' ? 'hoy' : 'camino');

export function parseRoute(hash = '', role = 'alumno') {
  const [first, second, third] = String(hash).replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean)
    .map(part => { try { return decodeURIComponent(part); } catch { return ''; } });
  if (!first) return homeRoute(role);
  const old = !PAGES.includes(first) && Object.hasOwn(OLD_PAGES, first) ? OLD_PAGES[first] : undefined;
  if (old === undefined && !PAGES.includes(first)) return homeRoute(role);
  if (old === null) return first === 'aula' ? route(role === 'maestro' ? 'grupo' : 'clase') : homeRoute(role);
  let page = old ?? first;
  if (first === 'repasar' && role !== 'maestro') return route('mochila', 'tarjetas');
  // Cada rol tiene sus lugares: un enlace del otro lado lleva al equivalente.
  if (role === 'maestro' && page === 'camino') page = 'biblioteca';
  else if (role === 'maestro' && page === 'mochila') page = 'biblioteca';
  else if (role === 'maestro' && page === 'clase') page = 'grupo';
  else if (role !== 'maestro' && page === 'mensajes') page = 'clase';
  else if (role !== 'maestro' && page === 'biblioteca') page = 'camino';
  else if (role !== 'maestro' && TEACHER_PAGES.includes(page)) return homeRoute(role);
  if (WITH_CONTENT.has(page)) {
    const id = resolveContentId(second);
    if (!id) return page === 'proyectar' ? homeRoute(role) : route(page);
    const wanted = Object.hasOwn(OLD_MOMENTS, third ?? '') ? OLD_MOMENTS[third] : third;
    return route(page, id, page === 'camino' && MOMENT_VIEWS.includes(wanted) ? wanted : null);
  }
  if (WITH_TOOL.has(page) && page === first) return route(page, TOOL_ID.test(second ?? '') ? second : null);
  return route(page);
}

export function formatRoute({ page, id = null, moment = null } = {}) {
  if (!PAGES.includes(page)) return '#/';
  const parts = [page];
  if (id && WITH_CONTENT.has(page) && resolveContentId(id)) {
    parts.push(resolveContentId(id));
    if (page === 'camino' && MOMENT_VIEWS.includes(moment)) parts.push(moment);
  } else if (WITH_TOOL.has(page) && TOOL_ID.test(id ?? '')) parts.push(id);
  return `#/${parts.join('/')}`;
}
