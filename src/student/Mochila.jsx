// «Mochila»: buscar cualquier cosa del recorrido y abrirla en el momento justo.
// Las tarjetas de repaso y el glosario viven acá (#/mochila/tarjetas y /glosario).
import { Suspense, lazy, useEffect, useState } from 'react';
import { CONTENTS, STATIONS, contentById, stationOf } from '../curriculum/route.js';
import { contentState, getLastContent } from '../curriculum/steps.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, Button, Field, Icono, Plate, Row, Rows, StateMark, linkTo } from '../ui/kit.jsx';
import { crearMemoria } from '../utils/memoria.js';
import { getActiveProfile } from '../utils/storage.js';
import { MOMENTO_DE, TIPOS, buscar, palabrasBuscadas, tiposDe } from './busqueda.js';
import { casoDe } from './datos.js';
import MarcaDeEstado from './MarcaDeEstado.jsx';
import useRecorrido from './useRecorrido.js';
import './estudiante.css';

const RepasoReview = lazy(() => import('../legacy/RepasoReview.jsx'));
const Library = lazy(() => import('../legacy/Library.jsx'));

const ICONO = { simulador: 'jugar', caso: 'caso', teoria: 'teoria', ejercicios: 'ejercicio', tarjetas: 'tarjetas' };
// Las tarjetas que existen son de tiro parabólico (estaciones 1 y 2).
const ESTACIONES_CON_TARJETAS = ['cinematica', 'tiro-parabolico'];

// La búsqueda se recuerda al abrir un resultado y volver.
const recuerdos = crearMemoria();
const vacio = { q: '', tipo: 'todo', estacion: '' };

function Herramienta({ titulo, children }) {
  const { t } = useTranslation();
  return <div className="pf-wrap st-herramienta">
    <BackLink to={['mochila']}>{t('ui.nav.mochila')}</BackLink>
    <h1 className="pf-h1">{titulo}</h1>
    <Suspense fallback={<p className="pf-cargando" role="status">{t('ui.cargando')}</p>}>{children}</Suspense>
  </div>;
}

/** Resultado con sus momentos a un toque. */
function Resultado({ id }) {
  const { t, language } = useTranslation();
  const contenido = contentById(id);
  const tipos = tiposDe(id, { conCaso: Boolean(casoDe(id)) });
  return <li className="st-resultado" data-tono={stationOf(id).tone}>
    <a className="st-resultado-titulo" href={linkTo(['camino', id])}>
      <StateMark state={contentState(id)} label={false} />
      <b>{pickLang(contenido.short, language)}</b>
      <span>{pickLang(contenido.question, language)}</span>
    </a>
    <ul className="st-resultado-momentos" aria-label={t('st.mochila.abrir', { name: pickLang(contenido.short, language) })}>
      {tipos.map(tipo => <li key={tipo}>
        <a href={linkTo(['camino', id, MOMENTO_DE[tipo]])}><Icono name={ICONO[tipo]} size={18} />{t(`st.tipo.${tipo}`)}</a>
      </li>)}
    </ul>
  </li>;
}

function FilaDeTipo({ id, tipo }) {
  const { t, language } = useTranslation();
  const contenido = contentById(id);
  const caso = tipo === 'caso' ? casoDe(id) : null;
  return <Row to={['camino', id, MOMENTO_DE[tipo]]} icon={ICONO[tipo]} tone={stationOf(id).tone}
    title={pickLang(contenido.short, language)} text={caso ? pickLang(caso.title, language) : pickLang(contenido.question, language)}
    end={<span className="pf-oculto">{t(`st.tipo.${tipo}`)}</span>} />;
}

function Buscador() {
  const { t, language } = useTranslation();
  useRecorrido();
  const perfil = getActiveProfile();
  const [filtro, setFiltro] = useState(() => recuerdos.get(perfil) ?? vacio);
  useEffect(() => { recuerdos.set(perfil, filtro); }, [perfil, filtro]);
  const { q, tipo, estacion } = filtro;
  const cambiar = cambios => setFiltro(valor => ({ ...valor, ...cambios }));

  const buscando = palabrasBuscadas(q).length > 0;
  const enEstacion = id => !estacion || stationOf(id).id === estacion;
  const ids = (buscando ? buscar(q) : CONTENTS.map(item => item.id)).filter(enEstacion);
  const conTipo = tipo === 'todo' || tipo === 'tarjetas' ? ids : ids.filter(id => tiposDe(id, { conCaso: Boolean(casoDe(id)) }).includes(tipo));
  const tarjetas = tipo === 'tarjetas' && (!estacion || ESTACIONES_CON_TARJETAS.includes(estacion))
    && (!buscando || ids.some(id => id.includes('parabolico')));
  const cantidad = tipo === 'tarjetas' ? Number(tarjetas) : conTipo.length;
  const ultimo = getLastContent();

  const filas = lista => {
    if (tipo === 'todo' && buscando) return <ul className="st-resultados">{lista.map(id => <Resultado key={id} id={id} />)}</ul>;
    return <Rows>{lista.map(id => (tipo === 'todo'
      ? <Row key={id} to={['camino', id]} lead={<MarcaDeEstado id={id} />} title={pickLang(contentById(id).short, language)} text={pickLang(contentById(id).question, language)} />
      : <FilaDeTipo key={id} id={id} tipo={tipo} />))}</Rows>;
  };

  return <div className="pf-wrap st-mochila">
    <h1 className="pf-h1">{t('ui.nav.mochila')}</h1>
    <div className="st-mochila-cuerpo">
      <div className="st-mochila-filtros">
        <form role="search" onSubmit={evento => evento.preventDefault()}>
          <Field label={t('st.mochila.buscar')} id="st-buscar">
            {campo => <div className={q ? 'pf-entrada-con-boton' : undefined}>
              <input {...campo} type="search" enterKeyHint="search" autoComplete="off" value={q} placeholder={t('st.mochila.ejemplo')} onChange={evento => cambiar({ q: evento.target.value })} />
              {q && <button type="button" onClick={() => cambiar({ q: '' })}>{t('st.mochila.limpiar')}</button>}
            </div>}
          </Field>
        </form>
        <div className="st-mochila-selectores">
          <Field label={t('st.mochila.tipo')} id="st-tipo">
            {campo => <select {...campo} value={tipo} onChange={evento => cambiar({ tipo: evento.target.value })}>
              {['todo', ...TIPOS].map(id => <option key={id} value={id}>{t(`st.filtro.${id}`)}</option>)}
            </select>}
          </Field>
          <Field label={t('st.mochila.estacion')} id="st-estacion">
            {campo => <select {...campo} value={estacion} onChange={evento => cambiar({ estacion: evento.target.value })}>
              <option value="">{t('st.mochila.todas')}</option>
              {STATIONS.map(item => <option key={item.id} value={item.id}>{item.n}. {pickLang(item.name, language)}</option>)}
            </select>}
          </Field>
        </div>
      </div>

      <div className="st-mochila-resultados">
        {!buscando && tipo === 'todo' && !estacion && <section aria-labelledby="st-ultimo">
          <h2 id="st-ultimo" className="pf-h3">{t('ui.loUltimo')}</h2>
          {ultimo ? <Rows><Row to={['camino', ultimo]} lead={<MarcaDeEstado id={ultimo} />} title={pickLang(contentById(ultimo).short, language)} text={pickLang(contentById(ultimo).question, language)} /></Rows>
            : <div className="st-sin-ultimo"><p>{t('st.mochila.ultimoVacio')}</p><Button kind="secondary" to={['camino', 'mru']} iconEnd="seguir">{t('st.mochila.arrancar')}</Button></div>}
        </section>}

        <p className={buscando || tipo !== 'todo' || estacion ? 'st-cuenta' : 'pf-oculto'} role="status">
          {cantidad === 1 ? t('st.mochila.unResultado') : t('st.mochila.resultados', { n: cantidad })}
        </p>

        {cantidad === 0 ? <div className="st-sin-resultados">
          <p>{buscando ? t('st.mochila.nada', { q: q.trim() }) : tipo === 'tarjetas' ? t('st.mochila.tarjetasOtra') : t('st.mochila.sinTipo')}</p>
          <div className="st-botones"><Button kind="secondary" onClick={() => setFiltro(vacio)}>{t('st.mochila.quitar')}</Button></div>
        </div>
          : tipo === 'tarjetas' ? <Rows><Row to={['mochila', 'tarjetas']} icon="tarjetas" tone="ambar" title={t('st.mochila.tarjetasTitulo')} text={t('st.mochila.tarjetasTexto')} /></Rows>
            : buscando ? filas(conTipo)
              : STATIONS.filter(item => conTipo.some(id => item.contents.includes(id))).map(item => <section key={item.id} className="st-grupo" data-tono={item.tone} aria-label={pickLang(item.name, language)}>
                <Plate station={item} />
                {filas(conTipo.filter(id => item.contents.includes(id)))}
              </section>)}
      </div>

      {!buscando && tipo === 'todo' && <section className="st-mochila-tambien" aria-labelledby="st-tambien">
        <h2 id="st-tambien" className="pf-h3">{t('st.mochila.tambien')}</h2>
        <Rows>
          <Row to={['mochila', 'tarjetas']} icon="tarjetas" tone="ambar" title={t('st.mochila.tarjetasTitulo')} text={t('st.mochila.tarjetasTexto')} />
          <Row to={['mochila', 'glosario']} icon="biblioteca" title={t('st.mochila.glosarioTitulo')} text={t('st.mochila.glosarioTexto')} />
        </Rows>
      </section>}
    </div>
  </div>;
}

export default function Mochila() {
  const { t } = useTranslation();
  const { route } = useApp();
  if (route.id === 'tarjetas') return <Herramienta titulo={t('st.mochila.tarjetasTitulo')}><RepasoReview /></Herramienta>;
  if (route.id === 'glosario') return <Herramienta titulo={t('st.mochila.glosarioTitulo')}><Library /></Herramienta>;
  return <Buscador />;
}
