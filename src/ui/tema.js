// Modo claro u oscuro. Si la persona no elige, sigue a su aparato.
// `public/tema.js` pone el primero antes de pintar; acá se cambia.
import { useSyncExternalStore } from 'react';

export const CLAVE_TEMA = 'pyfis:tema';
const VALIDOS = ['claro', 'oscuro'];
const oyentes = new Set();

/** 'claro', 'oscuro' o null (igual que el aparato). */
export function leerTema(storage) {
  try { const valor = storage.getItem(CLAVE_TEMA); return VALIDOS.includes(valor) ? valor : null; } catch { return null; }
}
export const resolverTema = (elegido, aparatoOscuro) => elegido ?? (aparatoOscuro ? 'oscuro' : 'claro');

const consulta = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let elegido = typeof window !== 'undefined' ? leerTema(window.localStorage) : null;

function aplicar() {
  document.documentElement.dataset.tema = resolverTema(elegido, Boolean(consulta?.matches));
  oyentes.forEach(avisar => avisar());
}

export function elegirTema(valor) {
  elegido = VALIDOS.includes(valor) ? valor : null;
  try {
    if (elegido) window.localStorage.setItem(CLAVE_TEMA, elegido);
    else window.localStorage.removeItem(CLAVE_TEMA);
  } catch { /* sin permiso para guardar: vale para esta visita */ }
  aplicar();
}

if (typeof window !== 'undefined') {
  consulta?.addEventListener?.('change', aplicar);
  window.addEventListener('storage', evento => {
    if (evento.key === CLAVE_TEMA) { elegido = leerTema(window.localStorage); aplicar(); }
  });
}

const suscribir = avisar => { oyentes.add(avisar); return () => oyentes.delete(avisar); };
const foto = () => `${elegido ?? 'auto'}|${resolverTema(elegido, Boolean(consulta?.matches))}`;

/** { elegido: 'claro' | 'oscuro' | 'auto', oscuro: boolean, elegirTema } */
export function useTema() {
  const [cual, visible] = useSyncExternalStore(suscribir, foto).split('|');
  return { elegido: cual, oscuro: visible === 'oscuro', elegirTema };
}
