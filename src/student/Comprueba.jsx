// «Comprobá»: tres preguntas, sin nota. Al final, qué quedó claro y qué
// conviene repasar (sin puntaje).
import { useEffect, useRef, useState } from 'react';
import { markStep } from '../curriculum/steps.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Icono, Notice } from '../ui/kit.jsx';
import { crearMemoria } from '../utils/memoria.js';
import { getActiveProfile } from '../utils/storage.js';
import { acomodar } from './acomodar.js';
import { mezclar, resumen } from './comprueba.js';
import MomentoHecho from './MomentoHecho.jsx';
import Texto from './Texto.jsx';
import Tramo from './Tramo.jsx';

const sesiones = crearMemoria();
const nueva = () => ({ actual: 0, elegidas: {}, semilla: Math.floor(Math.random() * 1e6) });

export default function Comprueba({ contentId, topic }) {
  const { t, language } = useTranslation();
  const { learning } = useApp();
  const clave = `${getActiveProfile()}:${contentId}`;
  const [sesion, setSesion] = useState(() => sesiones.get(clave) ?? nueva());
  const preguntas = (topic.quiz ?? []).slice(0, 3);
  const encabezado = useRef(null);
  const botones = useRef(null);
  const primera = useRef(true);
  const texto = valor => pickLang(valor, language);
  const actual = Math.min(sesion.actual, preguntas.length);
  const final = preguntas.length > 0 && actual >= preguntas.length;
  const respondio = Object.keys(sesion.elegidas).length > 0;

  useEffect(() => { sesiones.set(clave, sesion); }, [clave, sesion]);
  useEffect(() => { if (final && respondio) markStep(contentId, 'comproba'); }, [final, respondio, contentId]);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    encabezado.current?.focus();
  }, [actual]);

  const ir = index => setSesion(s => ({ ...s, actual: index }));
  const elegir = index => {
    if (sesion.elegidas[actual] != null) return;
    setSesion(s => ({ ...s, elegidas: { ...s.elegidas, [actual]: index } }));
    learning?.onQuizAnswer?.({ questionId: `${topic.id}:q${actual}`, correct: index === preguntas[actual].a });
    acomodar(botones);
  };

  const tramo = <Tramo className="is-chico" label={t('st.comproba.preguntas')} items={preguntas.map((_, index) => ({
    id: index, label: t('st.comproba.preguntaN', { n: index + 1 }), soloMarca: true,
    done: sesion.elegidas[index] != null, current: index === actual, onClick: () => ir(index),
  }))} />;

  if (final) {
    const { claro, repasar } = resumen(preguntas, sesion.elegidas);
    const lista = (indices, clase, icono) => <ul className={`st-lista-marcada ${clase}`}>
      {indices.map(index => <li key={index}>
        <Icono name={icono} size={22} />
        <span><small><Texto>{texto(preguntas[index].q)}</Texto></small><Texto>{texto(preguntas[index].why)}</Texto></span>
      </li>)}
    </ul>;
    return <div className="pf-wrap">
      <div className="st-columna st-cierre">
        {tramo}
        <h2 className="pf-h2" tabIndex={-1} ref={encabezado}>{t('st.comproba.cierre')}</h2>
        {claro.length > 0 && <section>
          <h3 className="pf-h3">{t('st.comproba.claro')}</h3>
          {lista(claro, 'is-claro', 'bien')}
        </section>}
        {repasar.length > 0 && <section>
          <h3 className="pf-h3">{t('st.comproba.repasar')}</h3>
          {lista(repasar, 'is-repasar', 'repetir')}
          <p><Button kind="quiet" icon="teoria" to={['camino', contentId, 'entende']}>{t('st.comproba.irEntende')}</Button></p>
        </section>}
        {respondio
          ? <MomentoHecho contentId={contentId} momento="comproba" logro={t(repasar.length ? 'st.comproba.logro' : 'st.comproba.logroTodo')}>
            <Button kind="quiet" onClick={() => setSesion(nueva())}>{t('st.comproba.otraVez')}</Button>
          </MomentoHecho>
          : <div><Button onClick={() => setSesion(nueva())}>{t('st.comproba.otraVez')}</Button></div>}
      </div>
    </div>;
  }

  const pregunta = preguntas[actual];
  const elegida = sesion.elegidas[actual];
  const orden = mezclar(pregunta.options.length, sesion.semilla + actual * 31);
  return <div className="pf-wrap">
    <div className="st-columna">
      {tramo}
      <p className="pf-rotulo">{t('st.comproba.de', { n: actual + 1, total: preguntas.length })} · {t('st.comproba.sinNota')}</p>
      <h2 className="pf-oculto" tabIndex={-1} ref={encabezado}>{t('st.comproba.preguntaN', { n: actual + 1 })}</h2>
      <fieldset className="st-opciones">
        <legend><Texto>{texto(pregunta.q)}</Texto></legend>
        {orden.map(index => {
          const marca = elegida == null ? null : index === pregunta.a ? 'correcta' : index === elegida ? 'elegida' : null;
          return <button key={index} type="button" className="st-opcion" data-marca={marca} aria-pressed={elegida === index} aria-disabled={elegida != null} onClick={() => elegir(index)}>
            <span><Texto>{texto(pregunta.options[index])}</Texto></span>
            {marca === 'correcta' && <span className="st-opcion-marca"><Icono name="bien" size={20} />{t('st.comproba.estaEs')}</span>}
            {marca === 'elegida' && <span className="st-opcion-marca"><Icono name="info" size={20} />{t('st.tuEleccion')}</span>}
          </button>;
        })}
      </fieldset>
      <div aria-live="polite">
        {elegida != null && (elegida === pregunta.a
          ? <Notice tone="bien" title={t('st.comproba.asi')}><Texto>{texto(pregunta.why)}</Texto></Notice>
          : <Notice tone="casi" icon="info" title={t('st.todavia')}><Texto>{texto(pregunta.why)}</Texto></Notice>)}
      </div>
      <div className="st-botones" ref={botones}>
        {elegida != null
          ? <Button key="seguir" iconEnd="seguir" onClick={() => ir(actual + 1)}>{t(actual === preguntas.length - 1 ? 'st.comproba.verCierre' : 'st.comproba.siguiente')}</Button>
          : <Button key="saltar" kind="quiet" onClick={() => ir(actual + 1)}>{t('st.comproba.saltar')}</Button>}
      </div>
    </div>
  </div>;
}
