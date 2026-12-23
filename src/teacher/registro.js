// Lo que el docente marcó como dado queda en este aparato (por perfil), sin
// internet. Cada marca cuenta como una actividad del piloto.
import { useCallback, useState } from 'react';
import { readJSON, writeJSON } from '../utils/storage.js';
import { deshacer, limpiarRegistro, marcarDada } from './logica.js';

const KEY = 'pyfis:teacherGiven';
const MAXIMO = 300;

const leer = () => limpiarRegistro(readJSON(KEY, []));

export function useRegistro() {
  const [registro, setRegistro] = useState(leer);

  const marcar = useCallback((contentId, way) => {
    const next = marcarDada(leer(), { contentId, way }).slice(-MAXIMO);
    writeJSON(KEY, next);
    setRegistro(next);
    return next.at(-1);
  }, []);

  const quitar = useCallback(key => {
    const next = deshacer(leer(), key);
    writeJSON(KEY, next);
    setRegistro(next);
  }, []);

  return { registro, marcar, quitar };
}
