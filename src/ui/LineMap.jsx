// «La línea»: las 6 estaciones y los 13 contenidos como el cartel de recorrido
// de un colectivo. En el celular baja en vertical, con la pregunta de cada
// parada; en pantallas anchas se acuesta (ver @container en pyfis.css).
//
// states:  { [id]: 'nuevo' | 'en-curso' | 'hecho' }
// current: id del último que abrió (lleva el colectivo); null si no empezó
// onSelect + selected: elegir sin salir de la página; sin onSelect son enlaces
// href(id): a dónde lleva cada parada · data(id): dato corto a la derecha
import { STATIONS, contentById } from '../curriculum/route.js';
import { formatRoute } from '../utils/appRoute.js';
import { pickLang } from '../i18n/pickLang.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Plate } from './kit.jsx';
import Colectivo from './Colectivo.jsx';

const defaultHref = id => formatRoute({ page: 'camino', id });

function Stop({ id, state, current, selected, onSelect, href, data }) {
  const { t, language } = useTranslation();
  const content = contentById(id);
  const body = <>
    {current && <Colectivo className="pf-parada-colectivo" />}
    <span className="pf-parada-marca">{state === 'hecho' && <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M2.5 7.3l3 3 6-6.3" fill="none" stroke="currentColor" strokeWidth="2.6" /></svg>}</span>
    <span className="pf-parada-texto">
      <b>{pickLang(content.short, language)}</b>
      <span>{pickLang(content.question, language)}</span>
      {current && <span className="pf-parada-ultima">{t('ui.loUltimo')}</span>}
      {state !== 'nuevo' && <span className="pf-oculto">{t(`ui.estado.${state}`)}</span>}
    </span>
    {data != null && <span className="pf-parada-dato">{data}</span>}
  </>;
  return <li className="pf-parada" data-estado={state}>
    {onSelect
      ? <button type="button" className="pf-parada-boton" aria-pressed={selected} onClick={() => onSelect(id)}>{body}</button>
      : <a className="pf-parada-boton" href={href(id)}>{body}</a>}
  </li>;
}

export default function LineMap({ states = {}, current = null, selected = null, onSelect, href = defaultHref, data, label }) {
  const { t } = useTranslation();
  return <nav className="pf-linea" aria-label={label ?? t('ui.linea')}>
    <ol className="pf-linea-estaciones">
      {STATIONS.map(station => <li key={station.id} className="pf-linea-estacion" data-tono={station.tone} style={{ '--n': station.contents.length }}>
        <div className="pf-linea-cartel"><Plate station={station} /></div>
        <ol className="pf-linea-paradas">
          {station.contents.map(id => <Stop key={id} id={id} state={states[id] ?? 'nuevo'} current={current === id} selected={selected === id} onSelect={onSelect} href={href} data={data?.(id)} />)}
        </ol>
      </li>)}
    </ol>
  </nav>;
}
