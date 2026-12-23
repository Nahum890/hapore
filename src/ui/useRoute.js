// La pantalla actual es el hash de la dirección (ver utils/appRoute.js). Este
// hook lo escucha y recuerda por dónde ibas en cada pantalla, para que «atrás»
// vuelva al mismo lugar y no al principio.
import { useCallback, useEffect, useState } from 'react';
import { formatRoute, parseRoute } from '../utils/appRoute.js';

const positions = new Map();
let counter = 0;
const stamp = () => { counter += 1; window.history.replaceState({ pf: `${Date.now()}-${counter}` }, ''); return window.history.state.pf; };

export function useRoute(role) {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash, role));

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    let current = window.history.state?.pf ?? stamp();
    const remember = () => positions.set(current, window.scrollY);
    const sync = () => {
      // Una entrada con marca ya fue visitada: se llegó con atrás o adelante.
      const visited = window.history.state?.pf;
      current = visited ?? stamp();
      setRoute({ ...parseRoute(window.location.hash, role), scroll: visited ? positions.get(visited) ?? 0 : 0 });
    };
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('hashchange', sync);
    setRoute(parseRoute(window.location.hash, role));
    return () => { window.removeEventListener('scroll', remember); window.removeEventListener('hashchange', sync); };
  }, [role]);

  /** go('camino', 'mru', 'practica') · con { replace: true } no deja entrada en el historial. */
  const go = useCallback((page, id = null, moment = null, { replace = false } = {}) => {
    const hash = formatRoute({ page, id, moment });
    if (window.location.hash === hash) { window.scrollTo(0, 0); return; }
    if (!replace) { window.location.hash = hash; return; }
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }, []);

  return [route, go];
}
