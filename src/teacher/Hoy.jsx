// «Hoy»: qué dar y cómo darlo, en una pantalla. El contenido sugerido es el que
// sigue al último marcado como dado; se puede elegir otro de los 13.
import { useEffect, useState } from 'react';
import { contentById, stationOf } from '../curriculum/route.js';
import { pickLang } from '../curriculum/topics/recorrido.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Icono, Lamina, Notice, Plate } from '../ui/kit.jsx';
import { ICONO_DE_FORMA, compartir, fechaCorta, minuscula, puedeCompartir, useCopiar } from './comun.js';
import ElegirContenido from './ElegirContenido.jsx';
import { FORMAS, avisoParaCasa, dadaEn, porqueSugerido, sugerido, ultimaDada } from './logica.js';
import { leerPedido, pedir } from './pedido.js';
import { planDe } from './planes.js';
import { useRegistro } from './registro.js';
import useImprimir, { sinImpresion } from './useImprimir.jsx';
import './teacher.css';

/** El aviso que se manda al grupo para trabajar el contenido en casa. */
function AvisoCasa({ contentId }) {
  const { t, language } = useTranslation();
  const [estado, copiar] = useCopiar();
  const texto = avisoParaCasa(contentId, { t, language, ubicacion: window.location });
  // Los botones van primero para que se vean en el celular; abajo, lo que se copia.
  return <div className="te-aviso">
    <div className="te-acciones">
      <Button onClick={async () => { if (!await copiar(texto)) document.getElementById('te-aviso-texto')?.select(); }}>{t('te.via.casa.boton')}</Button>
      {puedeCompartir() && <Button kind="secondary" onClick={() => compartir({ text: texto })}>{t('te.grupo.compartir')}</Button>}
    </div>
    {estado && <p className="te-dato" role="status">{t(estado === 'copiado' ? 'te.via.casa.copiado' : 'te.via.casa.manual')}</p>}
    <label htmlFor="te-aviso-texto">{t('te.aviso.campo')}</label>
    <textarea id="te-aviso-texto" className="pf-entrada" readOnly rows={10} value={texto} onFocus={event => event.target.select()} />
  </div>;
}

export default function Hoy() {
  const { t, language } = useTranslation();
  const { registro, marcar, quitar } = useRegistro();
  // El sugerido y su porqué se fijan al entrar: no cambian al marcarlo como dado.
  const sugerir = () => ({ id: sugerido(registro), ...porqueSugerido(registro) });
  const [sugerencia, setSugerencia] = useState(sugerir);
  const inicial = sugerencia.id;
  const [elegido, setElegido] = useState(() => leerPedido('contenido'));
  const [forma, setForma] = useState(() => leerPedido('forma') ?? ultimaDada(registro)?.way ?? 'proyector');
  const [eligiendo, setEligiendo] = useState(false);
  const [recien, setRecien] = useState(null); // lo que se acaba de marcar (para deshacer)
  const [imprimir, hoja] = useImprimir();
  useEffect(() => { pedir('dentro', true); }, []);

  const contentId = contentById(elegido)?.id ?? inicial;
  const content = contentById(contentId);
  const station = stationOf(contentId);
  const nombre = pickLang(content.short, language);
  const plan = planDe(contentId);
  const anterior = dadaEn(registro, contentId);
  const proxima = sugerido(registro);
  const marcada = recien && registro.some(item => item.key === recien.key) && recien.contentId === contentId ? recien : null;

  const elegir = id => {
    pedir('contenido', id);
    setElegido(id);
    setRecien(null);
  };
  // Al marcar se sigue viendo este contenido; la próxima visita ya sugiere el que sigue.
  const marcarDada = () => {
    setRecien(marcar(contentId, forma));
    pedir('contenido', null);
  };
  const elegirForma = way => {
    pedir('forma', way);
    setForma(way);
  };
  const verSiguiente = () => {
    setSugerencia(sugerir());
    elegir(null);
    window.scrollTo(0, 0);
  };

  return <div className="te-hoy">
    <div className="pf-wrap te-cabeza">
      <div className="te-cabeza-texto">
        <p className="pf-rotulo">{t(contentId === inicial ? 'te.hoy.sugerido' : 'te.hoy.elegido')}</p>
        {contentId === inicial && <p className="te-dato">{t(`te.hoy.porque.${sugerencia.motivo}`, sugerencia.anterior ? { nombre: pickLang(contentById(sugerencia.anterior).short, language) } : undefined)}</p>}
        <Plate station={station} />
        <h1 className="pf-h1">{nombre}</h1>
        <p className="te-pregunta">{pickLang(content.question, language)}</p>
        {anterior && !marcada && <p className="te-dato">{t('te.hoy.yaDada', { fecha: fechaCorta(anterior.at) })}</p>}
        <div className="te-acciones">
          <Button kind="secondary" icon="camino" aria-haspopup="dialog" onClick={() => setEligiendo(true)}>{t('te.hoy.elegirOtro')}</Button>
          {contentId !== inicial && <Button kind="quiet" onClick={() => elegir(null)}>{t('te.hoy.volverSugerido')}</Button>}
        </div>
      </div>
      <div className="te-lamina"><Lamina id={contentId} ground eager /></div>
    </div>

    <section className="te-como" data-tono={station.tone} aria-labelledby="te-como-titulo">
      <div className="pf-wrap">
        <h2 id="te-como-titulo" className="pf-h2">{t('te.hoy.como')}</h2>
        <div className="te-vias" role="group" aria-labelledby="te-como-titulo">
          {FORMAS.map(way => <button key={way} type="button" className="te-via" aria-pressed={forma === way} onClick={() => elegirForma(way)}>
            <Icono name={ICONO_DE_FORMA[way]} /><span>{t(`te.via.${way}`)}</span>
          </button>)}
        </div>
        {forma === 'proyector' && <Button icon="proyectar" to={['proyectar', contentId]}>{t('te.via.proyector.boton')}</Button>}
        {forma === 'papel' && (sinImpresion()
          ? <Notice>{t('te.hoja.app')}</Notice>
          : <>
            <Button icon="imprimir" onClick={() => imprimir(contentId)}>{t('te.via.papel.boton')}</Button>
            <p className="te-dato">{t('te.hoja.aparte')}</p>
          </>)}
        {forma === 'casa' && <AvisoCasa key={contentId} contentId={contentId} />}
        <ol className="te-pasos">
          {plan[forma].map((paso, index) => <li key={`${contentId}-${forma}-${index}`}>{pickLang(paso, language)}</li>)}
        </ol>
      </div>
    </section>

    <div className="pf-wrap te-despues">
      {marcada
        ? <Notice tone="bien" live title={t('te.hoy.marcada', { nombre, forma: minuscula(t(`te.via.${marcada.way}`)) })}>
          <div className="te-acciones">
            <Button kind="quiet" onClick={() => { quitar(marcada.key); setRecien(null); }}>{t('te.hoy.deshacer')}</Button>
            {proxima !== contentId && <Button kind="quiet" iconEnd="seguir" onClick={verSiguiente}>{t('te.hoy.siguiente', { nombre: pickLang(contentById(proxima).short, language) })}</Button>}
          </div>
        </Notice>
        : <Button kind="secondary" icon="bien" onClick={marcarDada}>{t('te.hoy.marcar')}</Button>}
      <Button kind="quiet" to={['biblioteca', contentId]} iconEnd="seguir">{t('te.hoy.ver')}</Button>
    </div>

    <ElegirContenido open={eligiendo} onClose={() => setEligiendo(false)} selected={contentId}
      dadas={[...new Set(registro.map(item => item.contentId))]} onElegir={elegir} />
    {hoja}
  </div>;
}
