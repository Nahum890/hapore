// Cosas chicas que usan varias pantallas del docente.
import { useCallback, useState } from 'react';

export const ICONO_DE_FORMA = { proyector: 'proyectar', papel: 'imprimir', casa: 'casa' };

export function fechaCorta(iso) {
  try { return new Date(iso).toLocaleDateString('es-PY', { day: 'numeric', month: 'short' }); } catch { return ''; }
}

export function fechaConHora(iso) {
  try { return new Date(iso).toLocaleString('es-PY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
}

export const minuscula = texto => texto.charAt(0).toLowerCase() + texto.slice(1);

/** Copia al portapapeles; devuelve 'copiado' o 'error' y lo recuerda. */
export function useCopiar() {
  const [estado, setEstado] = useState(null);
  const copiar = useCallback(async texto => {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado('copiado');
      return true;
    } catch {
      setEstado('error');
      return false;
    }
  }, []);
  return [estado, copiar, () => setEstado(null)];
}

export const puedeCompartir = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

export async function compartir(datos) {
  try { await navigator.share(datos); } catch { /* cerró la ventana de compartir */ }
}
