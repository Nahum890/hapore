// Un contenido del camino: nombre, pregunta, las cuatro paradas siempre a la
// vista y el momento elegido (#/camino/<id>/<momento>).
import { useEffect } from 'react';
import { contentDetail } from '../curriculum/content.js';
import { MOMENTS, contentState, getSteps, nextMoment, setLastContent } from '../curriculum/steps.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, Button, Empty, Lamina, Listen, Plate, linkTo } from '../ui/kit.jsx';
import Caso from './Caso.jsx';
import Comprueba from './Comprueba.jsx';
import { casoDe } from './datos.js';
import Entende from './Entende.jsx';
import Explora from './Explora.jsx';
import { leerTodo } from './lectura.js';
import Practica from './Practica.jsx';
import Tramo from './Tramo.jsx';
import useRecorrido from './useRecorrido.js';
import './estudiante.css';

/** Una acción principal y, si alguien prefiere otra puerta, dos enlaces. */
function Inicio({ contentId, topic, nombre, pregunta }) {
  const { t } = useTranslation();
  const estado = contentState(contentId);
  const sigue = nextMoment(contentId);
  const puertas = [
    topic?.sim && { momento: 'explora', title: t('st.inicio.jugar') },
    casoDe(contentId) && { momento: 'caso', title: t('st.inicio.caso') },
    topic && { momento: 'entende', title: t('st.inicio.leer') },
  ].filter(Boolean);
  const principal = estado === 'nuevo' ? puertas[0]
    : estado === 'hecho' ? { momento: 'entende', title: t('st.inicio.repasar') }
      : { momento: sigue, title: t('st.seguirCon', { name: t(`st.momento.${sigue}`) }) };
  const otras = puertas.filter(puerta => puerta.momento !== principal?.momento);

  return <div className="pf-wrap st-inicio">
    <div className="st-inicio-texto">
      {principal ? <>
        <Button to={['camino', contentId, principal.momento]} iconEnd="seguir">{principal.title}</Button>
        {principal.momento === 'explora' && <p className="st-inicio-nota">{t('st.inicio.jugarTexto')}</p>}
        {otras.length > 0 && <div className="st-otras">
          <h2 className="pf-h3">{t('st.inicio.elegir')}</h2>
          <ul>{otras.map(puerta => <li key={puerta.momento}><Button kind="quiet" to={['camino', contentId, puerta.momento]}>{puerta.title}</Button></li>)}</ul>
        </div>}
      </> : <Empty title={t('st.preparando.titulo')}><p>{t('st.preparando.texto')}</p></Empty>}
      <Listen id={`${contentId}-pregunta`} text={leerTodo([nombre, pregunta])} />
    </div>
    <Lamina id={contentId} ground eager />
  </div>;
}

export default function Contenido() {
  const { t, language } = useTranslation();
  const { route } = useApp();
  useRecorrido();
  const detalle = contentDetail(route.id);
  const contentId = detalle?.id;
  useEffect(() => { if (contentId) setLastContent(contentId); }, [contentId]);
  if (!detalle) return null;

  const { topic, station } = detalle;
  const momento = route.moment;
  const nombre = pickLang(topic?.name ?? detalle.short, language);
  const pregunta = pickLang(detalle.question, language);
  const pasos = getSteps(contentId);
  const caso = casoDe(contentId);
  const sinDatos = !topic && momento && momento !== 'explora' && momento !== 'caso';

  return <div className="st-contenido" data-tono={station.tone}>
    <header className="pf-wrap st-contenido-cabeza">
      <div className="st-cabeza-arriba">
        <BackLink to={['camino']}>{t('ui.nav.camino')}</BackLink>
        <Plate station={station} />
      </div>
      <h1 className={momento ? 'pf-h1 st-nombre-chico' : 'pf-h1'}>{momento ? pickLang(detalle.short, language) : nombre}</h1>
      {(!momento || momento === 'explora') && <p className={momento ? 'st-pregunta-chica' : 'pf-lead'}>{pregunta}</p>}
    </header>
    <div className="st-pestanas">
      <div className="pf-wrap">
        <Tramo label={t('st.momentos')} items={MOMENTS.map(item => ({
          id: item, label: t(`st.momento.${item}`), done: pasos[item],
          current: momento === item || (item === 'explora' && momento === 'caso'),
          href: linkTo(['camino', contentId, item]),
        }))} />
      </div>
    </div>
    <div className="st-vista" key={momento ?? 'inicio'}>
      {!momento && <Inicio contentId={contentId} topic={topic} nombre={nombre} pregunta={pregunta} />}
      {momento === 'explora' && <Explora contentId={contentId} topic={topic} />}
      {momento === 'caso' && (caso ? <Caso contentId={contentId} caso={caso} /> : <div className="pf-wrap">
        <Empty title={t('st.preparando.titulo')} action={<Button to={['camino', contentId, 'explora']}>{t('st.inicio.jugar')}</Button>}>
          <p>{t('st.caso.preparando')}</p>
        </Empty>
      </div>)}
      {sinDatos && <div className="pf-wrap">
        <Empty title={t('st.preparando.titulo')} action={<Button to={['camino']}>{t('st.volverCamino')}</Button>}><p>{t('st.preparando.texto')}</p></Empty>
      </div>}
      {momento === 'entende' && topic && <Entende contentId={contentId} topic={topic} />}
      {momento === 'practica' && topic && <Practica contentId={contentId} topic={topic} />}
      {momento === 'comproba' && topic && <Comprueba contentId={contentId} topic={topic} />}
    </div>
  </div>;
}
