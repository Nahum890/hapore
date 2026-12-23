// El molde de las páginas de lectura (cómo funciona, datos, piloto y acerca):
// volver, título y una columna de texto en secciones.
import { useId } from 'react';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, PageHead } from '../ui/kit.jsx';
import './entry.css';

export function Lectura({ titulo, lead, children }) {
  const { back, go } = useApp();
  // Si se llegó directo por un enlace, no hay a dónde volver: al inicio.
  const volver = () => (window.history.length > 1 ? back() : go('bienvenida'));
  return <div className="pf-wrap">
    <div className="en-lectura">
      <PageHead title={titulo} lead={lead} back={<BackLink onClick={volver} />} />
      {children}
    </div>
  </div>;
}

export function Seccion({ titulo, children }) {
  const id = useId();
  return <section className="en-seccion" aria-labelledby={id}>
    <h2 id={id} className="pf-h2">{titulo}</h2>
    {children}
  </section>;
}
