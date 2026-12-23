// «Biblioteca»: los 13 contenidos por estación y, al abrir uno, proyectarlo, verlo
// como estudiante, imprimirlo y lo que dice el MEC.
import { useEffect, useState } from 'react';
import PdfButton from '../components/PdfButton.jsx';
import TopicIcon from '../components/topics/TopicIcon.jsx';
import { contentDetail } from '../curriculum/content.js';
import { STATIONS, contentById } from '../curriculum/route.js';
import { normalize, pickLang, topicById } from '../curriculum/topics/recorrido.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, Button, Empty, Field, Icono, Lamina, Notice, Plate, Row, Rows } from '../ui/kit.jsx';
import SegunMec from './biblioteca/SegunMec.jsx';
import VistaEstudiante from './biblioteca/VistaEstudiante.jsx';
import HojaImpresa from './HojaImpresa.jsx';
import { leerPedido, pedir } from './pedido.js';
import { useRegistro } from './registro.js';
import useImprimir, { sinImpresion } from './useImprimir.jsx';
import './teacher.css';

// La ficha PDF con gráficos existe solo para tiro parabólico.
const CON_FICHA = new Set(['movimiento-parabolico', 'parabolico-progresivo']);

const textoDeBusqueda = (id, station) => {
  const content = contentById(id);
  const topic = topicById(id);
  return normalize([content.short, content.question, station.name, topic?.name]
    .flatMap(value => (value ? [value.es, value.gn] : []))
    .concat(topic?.keywords ?? []).join(' '));
};

function Indice() {
  const { t, language } = useTranslation();
  const { registro } = useRegistro();
  const [busqueda, setBusqueda] = useState(() => leerPedido('busqueda') ?? '');
  const q = normalize(busqueda.trim());
  const buscar = valor => { setBusqueda(valor); pedir('busqueda', valor); };
  const estaciones = STATIONS
    .map(station => ({ station, contents: station.contents.filter(id => !q || textoDeBusqueda(id, station).includes(q)) }))
    .filter(item => item.contents.length);
  const dadas = new Set(registro.map(item => item.contentId));

  return <div className="pf-wrap">
    <header className="pf-pagina-cabeza">
      <h1 className="pf-h1">{t('ui.nav.biblioteca')}</h1>
      <p className="pf-lead">{t('te.bib.lead')}</p>
    </header>
    <div className="te-buscar">
      <Field label={t('te.bib.buscar')}>{props => <input {...props} type="search" value={busqueda} placeholder={t('te.bib.buscarEj')} onChange={event => buscar(event.target.value)} />}</Field>
    </div>
    {estaciones.length === 0
      ? <Empty title={t('te.bib.sinResultados', { q: busqueda.trim() })} action={<Button kind="secondary" onClick={() => buscar('')}>{t('te.bib.limpiar')}</Button>} />
      : <div className="te-estaciones">
        {estaciones.map(({ station, contents }) => <section key={station.id} className="te-estacion" data-tono={station.tone}>
          <h2><Plate station={station} /></h2>
          <Rows>
            {contents.map(id => {
              const content = contentById(id);
              return <Row key={id} to={['biblioteca', id]} title={pickLang(content.short, language)} text={pickLang(content.question, language)}
                lead={<span className="pf-renglon-icono"><TopicIcon name={content.icon} /></span>}
                end={dadas.has(id) ? t('te.hoy.dada') : null} />;
            })}
          </Rows>
        </section>)}
      </div>}
  </div>;
}

/** Fila que abre su contenido ahí mismo (como un acordeón). */
function Desplegable({ id, icon, title, text, abierto, onAbrir, children }) {
  const abiertoEste = abierto === id;
  return <li>
    <button type="button" className="pf-renglon" aria-expanded={abiertoEste} aria-controls={`te-panel-${id}`} onClick={() => onAbrir(abiertoEste ? null : id)}>
      <span className="pf-renglon-icono"><Icono name={icon} /></span>
      <span className="pf-renglon-texto"><b>{title}</b><span>{text}</span></span>
      <span className="pf-renglon-fin"><Icono name="abajo" size={20} /></span>
    </button>
    <div id={`te-panel-${id}`} hidden={!abiertoEste}>{abiertoEste && <div className="te-panel">{children}</div>}</div>
  </li>;
}

function Contenido({ contentId }) {
  const { t, language } = useTranslation();
  const { go } = useApp();
  const content = contentDetail(contentId);
  const { station, topic } = content;
  const [abierto, setAbierto] = useState(null);
  const [respuestas, setRespuestas] = useState(true);
  const [imprimir, hoja] = useImprimir();
  const texto = valor => pickLang(valor, language);

  return <div data-tono={station.tone}>
    <div className="pf-wrap">
      <BackLink to={['biblioteca']}>{t('te.bib.volver')}</BackLink>
      <div className="te-cabeza">
        <div className="te-cabeza-texto">
          <Plate station={station} />
          <h1 className="pf-h1">{texto(content.short)}</h1>
          <p className="te-pregunta">{texto(content.question)}</p>
          <Button icon="proyectar" to={['proyectar', contentId]}>{t('te.bib.proyectar')}</Button>
        </div>
        <div className="te-lamina"><Lamina id={contentId} ground eager /></div>
      </div>

      <ul className="te-desplegables pf-filas">
        <Desplegable id="estudiante" icon="persona" title={t('te.bib.ver')} text={t('te.bib.verTexto')} abierto={abierto} onAbrir={setAbierto}>
          <VistaEstudiante contentId={contentId} />
        </Desplegable>
        <Desplegable id="hoja" icon="imprimir" title={t('te.bib.imprimir')} text={t('te.bib.imprimirTexto')} abierto={abierto} onAbrir={setAbierto}>
          <label className="te-acciones">
            <input type="checkbox" checked={respuestas} onChange={event => setRespuestas(event.target.checked)} />
            <span>{t('te.hoja.conRespuestas')}</span>
          </label>
          {sinImpresion() ? <Notice><p>{t('te.hoja.app')}</p></Notice>
            : <Button kind="secondary" icon="imprimir" onClick={() => imprimir(contentId, respuestas)}>{t('te.hoja.imprimir')}</Button>}
          <p className="te-dato">{t('te.hoja.titulo')}</p>
          <div className="te-hoja-previa" tabIndex={0} role="region" aria-label={t('te.hoja.titulo')}><HojaImpresa contentId={contentId} conRespuestas={respuestas} /></div>
        </Desplegable>
        {CON_FICHA.has(contentId) && <Desplegable id="ficha" icon="bajar" title={t('te.bib.ficha')} text={t('te.bib.fichaTexto')} abierto={abierto} onAbrir={setAbierto}>
          <div className="te-herramienta"><PdfButton /></div>
        </Desplegable>}
        <li>
          <button type="button" className="pf-renglon" onClick={() => { pedir('contenido', contentId); go('hoy'); }}>
            <span className="pf-renglon-icono"><Icono name="hoy" /></span>
            <span className="pf-renglon-texto"><b>{t('te.bib.como')}</b><span>{t('te.bib.comoTexto')}</span></span>
            <span className="pf-renglon-fin"><Icono name="seguir" size={20} /></span>
          </button>
        </li>
      </ul>

      <div className="te-seccion te-idea">
        <h2 className="pf-h3">{t('te.bib.idea')}</h2>
        <ul>{[texto(topic.summary), texto(topic.more)].flatMap(lines => lines || []).map((line, index) => <li key={index}>{line}</li>)}</ul>
        {topic.mistake && <>
          <h2 className="pf-h3">{t('te.bib.ojo')}</h2>
          <p>{texto(topic.mistake)}</p>
        </>}
      </div>

      <SegunMec contentId={contentId} />
    </div>
    {hoja}
  </div>;
}

export default function Biblioteca() {
  const { route } = useApp();
  useEffect(() => { pedir('dentro', true); }, []);
  const content = route.id ? contentDetail(route.id) : null;
  return content ? <Contenido key={content.id} contentId={content.id} /> : <Indice />;
}
