// Vuelve a dibujar la pantalla cuando cambia el recorrido (un momento hecho en
// esta pestaña o en otra).
import { useEffect, useReducer } from 'react';
import { STEPS_EVENT } from '../curriculum/steps.js';

export default function useRecorrido() {
  const [version, avisar] = useReducer(value => value + 1, 0);
  useEffect(() => {
    window.addEventListener(STEPS_EVENT, avisar);
    window.addEventListener('storage', avisar);
    return () => {
      window.removeEventListener(STEPS_EVENT, avisar);
      window.removeEventListener('storage', avisar);
    };
  }, []);
  return version;
}
