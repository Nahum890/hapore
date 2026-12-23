// «Mi camino»: el recorrido. En la computadora, la línea acostada y debajo la
// parada elegida; en el celular, primero la parada que conviene y después la
// línea entera.
import { useLayoutEffect, useRef, useState } from 'react';
import { contentDetail } from '../curriculum/content.js';
import { ROUTE_IDS, contentById, resolveContentId } from '../curriculum/route.js';
import { MOMENTS, contentState, daysThisWeek, getLastContent, getSteps, hasStarted, nextMoment, suggestedContent } from '../curriculum/steps.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Lamina, Plate, linkTo } from '../ui/kit.jsx';
import LineMap from '../ui/LineMap.jsx';
import Texto from './Texto.jsx';
import Tramo from './Tramo.jsx';
import useRecorrido from './useRecorrido.js';
import './estudiante.css';

// La línea se acuesta cuando su contenedor mide 980 px o más (ver pyfis.css).
function useAncha(referencia) {
  const [ancha, setAncha] = useState(() => (globalThis.innerWidth ?? 0) >= 1044);
  useLayoutEffect(() => {
    const caja = referencia.current;
    if (!caja) return undefined;
    const medir = () => setAncha(caja.clientWidth >= 980);
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observador = new ResizeObserver(medir);
    observador.observe(caja);
    return () => observador.disconnect();
  }, [referencia]);
  return ancha;
}

function Parada({ id, rotulo }) {
  const { t, language } = useTranslation();
  const detalle = contentDetail(id);
  if (!detalle) return null;
  const { station, topic } = detalle;
  const estado = contentState(id);
  const pasos = getSteps(id);
  const nombre = pickLang(topic?.name ?? detalle.short, language);
  const logro = pickLang(topic?.why, language);
  const destino = estado === 'en-curso' ? ['camino', id, nextMoment(id)]
    : estado === 'nuevo' && topic?.sim ? ['camino', id, 'explora'] : ['camino', id];
  const accion = { nuevo: 'st.camino.empezar', 'en-curso': 'st.camino.seguir', hecho: 'st.camino.repasar' }[estado];

  return <section className="st-parada" data-tono={station.tone} aria-labelledby="st-parada-nombre">
    <div className="st-parada-texto">
      <div className="st-parada-titulo">
        {rotulo && <p className="st-parada-rotulo">{rotulo}</p>}
        <h2 id="st-parada-nombre" className="pf-h2">{nombre}</h2>
      </div>
      <Plate station={station} />
      <p className="st-parada-pregunta">{pickLang(detalle.question, language)}</p>
      {/* «Te sirve para…»: lo que se va a poder hacer al terminar. */}
      {logro && <p className="st-parada-logro"><Texto>{logro}</Texto></p>}
      <Button className="st-parada-boton" to={destino} iconEnd="seguir">{t(accion)}</Button>
      {estado !== 'nuevo' && <Tramo className="st-parada-momentos" label={t('st.camino.momentosDe', { name: pickLang(detalle.short, language) })} items={MOMENTS.map(momento => ({
        id: momento, label: t(`st.momento.${momento}`), done: pasos[momento], href: linkTo(['camino', id, momento]),
      }))} />}
    </div>
    <Lamina id={id} ground eager />
  </section>;
}

function LineaDeClase({ temas }) {
  const { t, language } = useTranslation();
  const ids = [...new Set((temas ?? []).map(resolveContentId).filter(id => ROUTE_IDS.includes(id)))];
  if (!ids.length) return null;
  const visibles = ids.slice(0, 3);
  return <p className="st-clase-linea">
    {t('st.camino.clase')}{' '}
    {visibles.map((id, index) => <span key={id}>
      {index > 0 && (index === visibles.length - 1 && ids.length <= 3 ? ` ${t('st.y')} ` : ', ')}
      <a href={linkTo(['camino', id])}>{pickLang(contentById(id).short, language)}</a>
    </span>)}
    {ids.length > 3 && ` ${t('st.camino.claseMas', { n: ids.length - 3 })}`}.
  </p>;
}

export default function Camino() {
  const { t } = useTranslation();
  const { classData } = useApp();
  useRecorrido();
  const caja = useRef(null);
  const ancha = useAncha(caja);
  const [elegida, setElegida] = useState(null);
  const sugerida = suggestedContent();
  const ultima = getLastContent();
  const dias = daysThisWeek();
  const estados = Object.fromEntries(ROUTE_IDS.map(id => [id, contentState(id)]));
  const rotuloSugerida = !hasStarted() ? t('st.camino.podesEmpezar')
    : estados[sugerida] === 'en-curso' ? t('st.camino.seguiCon')
      : t('st.camino.loQueSigue');
  const seleccion = elegida ?? sugerida;

  return <div className="pf-wrap st-camino" ref={caja}>
    <header className="st-camino-cabeza">
      <h1 className="pf-h1">{t('ui.nav.camino')}</h1>
      {/* Solo en positivo y solo si practicó: nada de casillas vacías. */}
      {dias > 0 && <p className="st-semana">{dias === 1 ? t('st.camino.semanaUno') : t('st.camino.semana', { n: dias })}</p>}
      <LineaDeClase temas={classData?.topics} />
    </header>
    {ancha ? <>
      <p className="pf-chico">{t('st.camino.elegiParada')}</p>
      <LineMap states={estados} current={ultima} selected={seleccion} onSelect={setElegida} />
      <div aria-live="polite">
        <Parada key={seleccion} id={seleccion} rotulo={seleccion === sugerida ? rotuloSugerida : null} />
      </div>
    </> : <>
      <Parada id={sugerida} rotulo={rotuloSugerida} />
      <section className="st-recorrido" aria-labelledby="st-recorrido-titulo">
        <h2 id="st-recorrido-titulo" className="pf-h2">{t('st.camino.toda')}</h2>
        <LineMap states={estados} current={ultima} />
      </section>
    </>}
  </div>;
}
