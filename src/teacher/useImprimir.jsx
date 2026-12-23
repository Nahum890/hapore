// Imprime una hoja sin salir de la pantalla: la monta aparte, fuera de la app,
// y el navegador muestra solo eso.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import HojaImpresa from './HojaImpresa.jsx';

// En la app instalada (Android) window.print() no hace nada: se avisa.
export const sinImpresion = () => Boolean(globalThis.window?.Capacitor?.isNativePlatform?.());

export default function useImprimir() {
  const [hoja, setHoja] = useState(null);

  useEffect(() => {
    if (!hoja) return undefined;
    const limpiar = () => setHoja(null);
    document.body.classList.add('te-imprimiendo');
    window.addEventListener('afterprint', limpiar);
    const espera = setTimeout(() => window.print(), 60);
    return () => {
      clearTimeout(espera);
      window.removeEventListener('afterprint', limpiar);
      document.body.classList.remove('te-imprimiendo');
    };
  }, [hoja]);

  const portal = hoja ? createPortal(<div className="te-hoja-portal"><HojaImpresa {...hoja} /></div>, document.body) : null;
  // Un objeto nuevo en cada pedido: «Imprimir» otra vez vuelve a abrir la ventana.
  // Las respuestas salen de fábrica, en página aparte.
  return [(contentId, conRespuestas = true) => setHoja({ contentId, conRespuestas }), portal];
}
