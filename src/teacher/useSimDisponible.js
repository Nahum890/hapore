// Qué simuladores ya existen. null mientras se averigua.
import { useEffect, useState } from 'react';

const cargarTipos = () => import('../sims/index.js')
  .then(({ SIMULATORS }) => new Set(Object.keys(SIMULATORS)))
  .catch(() => new Set());

export function useTiposDeSimulador() {
  const [tipos, setTipos] = useState(null);
  useEffect(() => {
    let vigente = true;
    cargarTipos().then(lista => { if (vigente) setTipos(lista); });
    return () => { vigente = false; };
  }, []);
  return tipos;
}

/** ¿Ya existe el simulador de este tema? */
export default function useSimDisponible(sim) {
  const tipos = useTiposDeSimulador();
  return tipos ? tipos.has(sim?.type) : null;
}
