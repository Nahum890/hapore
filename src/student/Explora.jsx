// «Explorá»: primero el simulador libre; después, si quiere, un reto o un caso.
import { useCallback, useEffect, useRef, useState } from 'react';
import SimLoader from '../components/topics/SimLoader.jsx';
import { markStep } from '../curriculum/steps.js';
import { fmt } from '../curriculum/practice.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Empty, Notice, Row, Rows } from '../ui/kit.jsx';
import { casoDe, retoDe } from './datos.js';
import MomentoHecho from './MomentoHecho.jsx';
import Texto from './Texto.jsx';
import { alCambiar, direccionReto, esSiONo, evaluarReto, sinExclamacion } from './reto.js';

/** null mientras se carga, false si ese simulador todavía no existe. */
function useSimDisponible(sim) {
  const [disponible, setDisponible] = useState(null);
  useEffect(() => {
    let vivo = true;
    if (sim) {
      import('../sims/index.js')
        .then(modulo => vivo && setDisponible(Boolean(modulo.SIMULATORS[sim.type])))
        .catch(() => vivo && setDisponible(false));
    }
    return () => { vivo = false; };
  }, [sim]);
  return sim ? disponible : false;
}

function Reto({ reto, abierto, lectura, onAbrir, onCerrar }) {
  const { t, language } = useTranslation();
  const [como, setComo] = useState(false);
  if (!abierto) return <div className="st-reto is-cerrado"><Button kind="secondary" icon="pista" onClick={onAbrir}>{t('st.reto.abrir')}</Button></div>;
  const texto = valor => pickLang(valor, language);
  const medida = numero => `${fmt(numero, 1)} ${reto.unit ?? ''}`.trim();
  const resultado = evaluarReto(reto, lectura);
  return <section className="st-reto" aria-labelledby="st-reto-titulo">
    <h2 id="st-reto-titulo" className="pf-h3">{t('st.reto.titulo')}</h2>
    <p><Texto>{texto(reto.text)}</Texto></p>
    <div aria-live="polite">
      {!resultado && !lectura && <p className="pf-chico">{t('st.reto.cuando')}</p>}
      {/* Hubo una prueba sin la medida del reto (la pelota no llegó al arco, la carga no subió pareja). */}
      {!resultado && lectura && <Notice tone="casi" icon="info" title={t('st.todavia')}>{t('st.reto.noAun')}</Notice>}
      {resultado?.estado === 'datos' && <Notice tone="casi" icon="info">{t('st.reto.datos', { datos: texto(reto.data) })}</Notice>}
      {resultado?.estado === 'logrado' && <Notice tone="bien" title={t('st.eso')}><Texto>{sinExclamacion(texto(reto.success))}</Texto></Notice>}
      {resultado?.estado === 'cerca' && <Notice tone="casi" title={t('st.casi')}><Texto>{sinExclamacion(texto(reto.near))}</Texto></Notice>}
      {resultado?.estado === 'lejos' && <Notice tone="casi" icon="info" title={t('st.todavia')}>
        {esSiONo(reto) ? t('st.reto.noAun') : t(`st.reto.${direccionReto(resultado)}`, { valor: medida(resultado.valor), objetivo: medida(resultado.objetivo) })}
      </Notice>}
    </div>
    <div className="st-botones">
      {reto.how && <Button kind="quiet" aria-expanded={como} onClick={() => setComo(valor => !valor)}>{t(como ? 'st.ocultarComo' : 'st.verComo')}</Button>}
      <Button kind="quiet" onClick={onCerrar}>{t('st.reto.cerrar')}</Button>
    </div>
    {como && <p className="st-reto-como"><Texto>{texto(reto.how)}</Texto></p>}
  </section>;
}

export default function Explora({ contentId, topic }) {
  const { t, language } = useTranslation();
  const sim = topic?.sim ?? null;
  const disponible = useSimDisponible(sim);
  const reto = retoDe(contentId);
  const caso = casoDe(contentId);
  const [probado, setProbado] = useState(false);
  const [retoAbierto, setRetoAbierto] = useState(false);
  const [lectura, setLectura] = useState(null);
  const conReto = useRef(false);
  useEffect(() => { conReto.current = retoAbierto; }, [retoAbierto]);
  // «Ya lo probé» aparece solo si la persona movió algo y el simulador no avisó
  // nada después de un rato (hay simuladores que no mandan lecturas).
  const [ofrecerListo, setOfrecerListo] = useState(false);
  const espera = useRef(0);
  useEffect(() => () => clearTimeout(espera.current), []);
  const tocar = () => { if (!espera.current) espera.current = setTimeout(() => setOfrecerListo(true), 12000); };

  const listo = useCallback(() => {
    markStep(contentId, 'explora');
    setProbado(true);
  }, [contentId]);
  // Los simuladores solo avisan después de una acción, nunca al abrirse. Con
  // null avisan que cambió un control después de la última prueba.
  const alLeer = useCallback(valores => {
    if (!valores) { setLectura(previa => alCambiar(reto, previa)); return; }
    listo();
    if (conReto.current) setLectura(valores);
  }, [listo, reto]);

  const bloqueHecho = probado
    ? <div className="st-columna" key="hecho"><MomentoHecho contentId={contentId} momento="explora" logro={t('st.explora.logro')} /></div>
    : ofrecerListo && <div key="listo"><Button kind="quiet" icon="bien" onClick={listo}>{t('st.explora.yaProbe')}</Button></div>;
  const bloqueReto = reto && disponible && <Reto key="reto" reto={reto} abierto={retoAbierto} lectura={lectura}
    onAbrir={() => { setLectura(null); setRetoAbierto(true); }} onCerrar={() => setRetoAbierto(false)} />;

  return <div className="pf-wrap st-explora">
    {disponible === false
      ? <Empty title={t('st.sim.preparandoTitulo')}><p>{t('st.sim.preparando')}</p></Empty>
      : <>
        <div className="st-sim" onPointerDownCapture={tocar} onKeyDownCapture={tocar} onInputCapture={tocar}>
          <SimLoader sim={sim} onReading={alLeer} />
        </div>
        <p className="st-guia">{t('st.explora.guia')}</p>
      </>}
    {/* Con el reto abierto, su respuesta va pegada al simulador. */}
    {retoAbierto ? <>{bloqueReto}{bloqueHecho}</> : <>{bloqueHecho}{bloqueReto}</>}
    {(caso || (disponible === false && topic)) && <div className="st-columna">
      <Rows>
        {caso && <Row to={['camino', contentId, 'caso']} icon="caso" title={t('st.inicio.caso')} text={pickLang(caso.title, language)} />}
        {disponible === false && topic && <Row to={['camino', contentId, 'entende']} icon="teoria" title={t('st.inicio.leer')} />}
      </Rows>
    </div>}
  </div>;
}
