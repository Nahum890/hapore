// «Ver un caso real»: un paso por pantalla, con al menos una predicción antes
// de la explicación. Cuenta como Explorá.
import { useEffect, useRef, useState } from 'react';
import { markStep } from '../curriculum/steps.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Icono, Notice } from '../ui/kit.jsx';
import MomentoHecho from './MomentoHecho.jsx';
import { acomodar } from './acomodar.js';
import Texto from './Texto.jsx';
import Tramo from './Tramo.jsx';

export default function Caso({ contentId, caso }) {
  const { t, language } = useTranslation();
  const [paso, setPaso] = useState(0);
  const [elegidas, setElegidas] = useState({});
  const titulo = useRef(null);
  const botones = useRef(null);
  const primera = useRef(true);
  const pasos = caso.steps;
  const final = paso >= pasos.length;
  const actual = pasos[paso];
  const pregunta = actual?.ask;
  const texto = valor => pickLang(valor, language);
  const opciones = pregunta ? (Array.isArray(pregunta.options) ? pregunta.options.map(texto) : texto(pregunta.options)) : [];
  const elegida = elegidas[paso];

  useEffect(() => { if (final) markStep(contentId, 'explora'); }, [final, contentId]);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    titulo.current?.focus();
  }, [paso]);

  const elegir = index => {
    if (elegida != null) return;
    setElegidas(valor => ({ ...valor, [paso]: index }));
    acomodar(botones);
  };

  return <article className="pf-wrap">
    <div className="st-columna">
      <header className="pf-pila" style={{ '--pila': '6px' }}>
        <h2 className="pf-h2" tabIndex={-1} ref={titulo}>{texto(caso.title)}</h2>
        {!final && <p className="pf-rotulo">{t('st.pasoDe', { n: paso + 1, total: pasos.length })}</p>}
      </header>
      {!final && <Tramo className="is-chico" label={t('st.caso.pasos')} items={pasos.map((_, index) => ({
        id: index, label: t('st.pasoN', { n: index + 1 }), soloMarca: true, done: index < paso, current: index === paso,
        onClick: index < paso ? () => setPaso(index) : undefined,
      }))} />}
      {!final ? <>
        <p className="st-texto"><Texto>{texto(actual.text)}</Texto></p>
        {pregunta && <fieldset className="st-opciones">
          <legend>{texto(pregunta.q)}</legend>
          {opciones.map((opcion, index) => {
            const marca = elegida == null ? null : index === pregunta.a ? 'correcta' : index === elegida ? 'elegida' : null;
            return <button key={opcion} type="button" className="st-opcion" data-marca={marca} aria-pressed={elegida === index} aria-disabled={elegida != null} onClick={() => elegir(index)}>
              <span>{opcion}</span>
              {marca === 'correcta' && <span className="st-opcion-marca"><Icono name="bien" size={20} />{t('st.caso.pasaEsto')}</span>}
              {marca === 'elegida' && <span className="st-opcion-marca"><Icono name="info" size={20} />{t('st.tuEleccion')}</span>}
            </button>;
          })}
        </fieldset>}
        <div aria-live="polite">
          {pregunta && elegida != null && (elegida === pregunta.a
            ? <Notice tone="bien" icon="bien"><Texto>{texto(pregunta.yes)}</Texto></Notice>
            : <Notice tone="casi" icon="info"><Texto>{texto(pregunta.no)}</Texto></Notice>)}
        </div>
        <div className="st-botones" ref={botones}>
          {!pregunta || elegida != null
            ? <Button key="seguir" iconEnd="seguir" onClick={() => setPaso(paso + 1)}>{t(paso === pasos.length - 1 ? 'st.caso.terminar' : 'st.seguir')}</Button>
            : <Button key="sin" kind="quiet" onClick={() => setPaso(paso + 1)}>{t('st.caso.sinResponder')}</Button>}
          {paso > 0 && <Button kind="quiet" onClick={() => setPaso(paso - 1)}>{t('st.anterior')}</Button>}
        </div>
      </> : <>
        <p className="st-texto"><Texto>{texto(caso.closing)}</Texto></p>
        <MomentoHecho contentId={contentId} momento="explora" logro={t('st.caso.logro')}>
          <Button kind="quiet" onClick={() => { setElegidas({}); setPaso(0); }}>{t('st.caso.otraVez')}</Button>
        </MomentoHecho>
      </>}
    </div>
  </article>;
}
