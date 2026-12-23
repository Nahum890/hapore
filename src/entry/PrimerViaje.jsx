// Primer viaje, sin cuenta: mover el colectivo, probar otra velocidad y, si
// quiere, ver por qué pasa. Recién ahí se nombra MRU y v = d / t.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button } from '../ui/kit.jsx';
import ViajeColectivo from './ViajeColectivo.jsx';
import { numero } from './viaje.js';

export default function PrimerViaje() {
  const { t } = useTranslation();
  const { user, go, session } = useApp();
  const [viajes, setViajes] = useState([]); // los últimos, el más nuevo primero
  const [porque, setPorque] = useState(false);
  const tituloPorque = useRef(null);

  useEffect(() => { if (porque) tituloPorque.current?.focus(); }, [porque]);

  const abrir = (page, id) => (user ? go(page, id) : session.startGuest('alumno', { to: id ? [page, id] : [page] }));
  const anotar = viaje => setViajes(lista => [{ ...viaje, n: (lista[0]?.n ?? 0) + 1 }, ...lista].slice(0, 4));
  const ultimo = viajes[0];
  const duracion = ultimo && numero(ultimo.tiempo);
  const temas = <Button kind="quiet" onClick={() => abrir('camino')}>{t('en.probar.temas')}</Button>;

  return <div className="en-probar">
    <header className="pf-wrap en-cabeza">
      <h1 className="pf-h1">{t('en.probar.titulo')}</h1>
      <p className="pf-lead">{t('en.probar.lead')}</p>
    </header>

    <ViajeColectivo boton={porque ? 'secondary' : 'primary'} onLlega={anotar}
      extras={!porque && <Button kind="secondary" onClick={() => setPorque(true)}>{t('en.probar.porque')}</Button>} />

    {porque && ultimo && <div className="pf-wrap">
      <section className="en-porque" aria-labelledby="en-porque-titulo">
        <h2 id="en-porque-titulo" className="pf-h2" tabIndex={-1} ref={tituloPorque}>{t('en.probar.porqueTitulo')}</h2>
        <p>{t('en.probar.porque1', { v: ultimo.velocidad })}</p>
        <p>{t('en.probar.porque2')}</p>
        <p>{t('en.probar.porque3', { v: ultimo.velocidad, igual: duracion.exacto ? '=' : '≈', t: duracion.texto })}</p>
        <div className="pf-fila">
          <Button onClick={() => abrir('camino', 'mru')}>{t('en.probar.seguir')}</Button>
          {temas}
        </div>
      </section>
    </div>}

    {viajes.length > 0 && <section className="pf-wrap en-viajes" aria-labelledby="en-viajes-titulo">
      <h2 id="en-viajes-titulo" className="pf-h3">{t('en.probar.viajes')}</h2>
      <ul>{viajes.map(viaje => <li key={viaje.n}>{t('en.probar.viaje', { v: viaje.velocidad, t: numero(viaje.tiempo).texto })}</li>)}</ul>
    </section>}

    {viajes.length > 0 && !porque && <div className="pf-wrap">{temas}</div>}
  </div>;
}
