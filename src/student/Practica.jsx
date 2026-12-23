// «Practicá»: tres ejercicios, uno por pantalla. La pista y la resolución están
// siempre a mano y no cuestan nada; cualquiera se puede dejar para después.
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Formula } from '../components/MathText.jsx';
import { fmt } from '../curriculum/practice.js';
import { markStep } from '../curriculum/steps.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { emptyRecording, nextRecording } from '../pedagogy/practiceRecording.js';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Empty, Notice, Row, Rows } from '../ui/kit.jsx';
import { crearMemoria } from '../utils/memoria.js';
import { getActiveProfile } from '../utils/storage.js';
import { acomodar } from './acomodar.js';
import { armarEjercicios, masDificil } from './ejercicios.js';
import { tomarMasPractica } from './masPractica.js';
import MomentoHecho from './MomentoHecho.jsx';
import { ayudaPara, revisarRespuesta } from './respuesta.js';
import Texto from './Texto.jsx';
import Tramo from './Tramo.jsx';

const ParabolicPractice = lazy(() => import('../legacy/ParabolicPractice.jsx'));
const CON_MAS_PRACTICA = new Set(['movimiento-parabolico', 'parabolico-progresivo']);

// Lo hecho en esta visita se guarda: cambiar de pestaña no borra nada.
const sesiones = crearMemoria();
const nueva = (ronda = 0) => ({ ronda, semilla: Math.floor(Math.random() * 1e6), actual: 0, items: {} });
const vacio = () => ({ texto: '', revision: null, dichas: [], pista: false, solucion: false, abierta: false, resuelto: false, dejado: false, grabado: emptyRecording() });

// «v = 15 m/s»: el número y la unidad van como texto, para que «m/s» no se
// dibuje como una fracción.
const Igualdad = ({ lado, valor }) => <span className="st-igualdad"><Formula text={lado} /> = {valor}</span>;

export default function Practica({ contentId, topic }) {
  const { t, language } = useTranslation();
  const { learning } = useApp();
  const clave = `${getActiveProfile()}:${contentId}`;
  const [sesion, setSesion] = useState(() => sesiones.get(clave) ?? nueva());
  const [mas, setMas] = useState(() => tomarMasPractica());
  const ejercicios = useMemo(() => armarEjercicios(topic.practice, sesion.semilla, sesion.ronda), [topic, sesion.semilla, sesion.ronda]);
  const dificil = useMemo(() => masDificil(ejercicios), [ejercicios]);
  const encabezado = useRef(null);
  const formulario = useRef(null);
  const primera = useRef(true);
  const inicios = useRef({});
  const texto = valor => pickLang(valor, language);

  const actual = Math.min(sesion.actual, ejercicios.length);
  const ejercicio = ejercicios[actual];
  const item = sesion.items[actual] ?? vacio();
  const terminado = ejercicios.length > 0 && actual >= ejercicios.length;
  const items = ejercicios.map((_, i) => sesion.items[i]);
  const resueltos = items.filter(x => x?.resuelto).length;
  const algoHecho = items.some(x => x?.resuelto || x?.solucion);
  const dejados = items.map((x, i) => (x && !x.resuelto && x.dejado ? i : null)).filter(i => i !== null);

  useEffect(() => { sesiones.set(clave, sesion); }, [clave, sesion]);
  useEffect(() => { if (terminado && algoHecho) markStep(contentId, 'practica'); }, [terminado, algoHecho, contentId]);
  useEffect(() => {
    inicios.current[actual] ??= Date.now();
    if (primera.current) { primera.current = false; return; }
    encabezado.current?.focus();
  }, [actual]);

  const cambiar = cambios => setSesion(s => ({ ...s, items: { ...s.items, [actual]: { ...vacio(), ...s.items[actual], ...cambios } } }));
  const ir = index => setSesion(s => ({ ...s, actual: index }));

  const comprobar = evento => {
    evento.preventDefault();
    const revision = { ...revisarRespuesta(ejercicio, item.texto), escrito: item.texto.trim().slice(0, 24) };
    acomodar(formulario);
    if (revision.estado === 'invalida') { cambiar({ revision }); return; }
    const bien = revision.estado === 'bien';
    const grabado = nextRecording(item.grabado, bien);
    if (grabado) {
      learning?.onExerciseResult?.({
        correct: bien,
        // Las pistas no cuestan: no restan puntos.
        hintsUsed: 0,
        exerciseId: `${topic.id}:${ejercicio.id}`,
        durationMs: Date.now() - (inicios.current[actual] ?? Date.now()),
        scenario: topic.id,
        expectedConcept: topic.id,
        errorType: bien ? null : revision.unitSlip ? 'unidades' : revision.motivo === 'signo' ? 'signo' : 'calculo',
      });
    }
    if (!bien) revision.ayuda = ayudaPara(revision.motivo, item.pista ? [...item.dichas, 'pista'] : item.dichas);
    cambiar({ revision, dichas: bien ? item.dichas : [...item.dichas, revision.ayuda], grabado: grabado ?? item.grabado, resuelto: item.resuelto || bien, dejado: false });
  };

  const nombre = texto(topic.name);
  const masPractica = CON_MAS_PRACTICA.has(contentId) && <section className="st-mas">
    <Rows>
      <Row onClick={() => setMas(valor => !valor)} aria-expanded={mas} icon="ejercicio" title={t('st.practica.mas')} text={t('st.practica.masTexto')} />
    </Rows>
    {mas && <Suspense fallback={<p className="pf-cargando" role="status">{t('ui.cargando')}</p>}>
      <ParabolicPractice topicName={nombre} />
    </Suspense>}
  </section>;

  if (!ejercicios.length) {
    return <div className="pf-wrap">
      <Empty title={t('st.preparando.titulo')}><p>{t('st.practica.preparando')}</p></Empty>
      {masPractica}
    </div>;
  }

  const tramo = <Tramo label={t('st.practica.ejercicios')} items={ejercicios.map((_, index) => ({
    id: index, label: t('st.practica.ejercicioN', { n: index + 1 }), soloMarca: true,
    done: Boolean(sesion.items[index]?.resuelto), current: index === actual, onClick: () => ir(index),
    nota: dejados.includes(index) ? t('st.practica.paraDespues') : null,
  }))} className="is-chico" />;

  if (terminado) {
    return <div className="pf-wrap">
      <div className="st-columna">
        {tramo}
        <h2 className="pf-h2" tabIndex={-1} ref={encabezado}>{t('st.practica.finTitulo')}</h2>
        <p className="st-texto">{resueltos === 0 ? t('st.practica.finSin') : resueltos === 1 ? t('st.practica.finUno') : t('st.practica.finVarios', { n: resueltos })}</p>
        {dejados.length > 0 && <Rows>
          {dejados.map(index => <Row key={index} onClick={() => ir(index)} icon="repetir" title={t('st.practica.volverA', { n: index + 1 })} />)}
        </Rows>}
        {algoHecho
          ? <MomentoHecho contentId={contentId} momento="practica" logro={t('st.practica.logro')}>
            <Button kind="secondary" icon="repetir" onClick={() => setSesion(nueva(sesion.ronda + 1))}>{t('st.practica.otros')}</Button>
          </MomentoHecho>
          : <div className="st-botones">
            <Button onClick={() => ir(0)}>{t('st.practica.volverEjercicios')}</Button>
            <Button kind="quiet" to={['camino']}>{t('st.volverCamino')}</Button>
          </div>}
        {masPractica}
      </div>
    </div>;
  }

  const revision = item.revision;
  const { ayuda } = revision ?? {};
  // Si el aviso ya trae la pista, no se muestra dos veces.
  const pistaEnAviso = ayuda === 'pista';
  const resultado = `${fmt(ejercicio.answer, ejercicio.decimals)} ${ejercicio.unit}`.trim();
  const unidad = ejercicio.unit;
  const aviso = ayuda === 'pista' ? <Texto>{texto(ejercicio.hint)}</Texto>
    : ayuda === 'guiaFormula' ? <>{t('st.practica.guiaFormula')} <span className="st-guia-formula"><Formula text={ejercicio.steps[0]} /></span></>
      : ayuda === 'guiaDatos' ? <>{t('st.practica.guiaDatos')} <span className="st-guia-formula"><Formula text={ejercicio.steps[1]} /></span></>
        : ayuda ? t(`st.motivo.${ayuda}`, { unidad }) : null;

  return <div className="pf-wrap">
    <div className="st-columna">
      <article className="st-ejercicio" aria-labelledby="st-ejercicio-titulo">
        <div className="st-ejercicio-cabeza">
          <h2 id="st-ejercicio-titulo" className="pf-rotulo" tabIndex={-1} ref={encabezado}>{t('st.practica.de', { n: actual + 1, total: ejercicios.length })}</h2>
          {tramo}
        </div>
        <p className="st-enunciado"><Texto>{texto(ejercicio.prompt)}</Texto></p>
        {actual === dificil && !item.resuelto && <p className="pf-chico">{t('st.practica.desafio')}</p>}
        <ul className="st-datos" aria-label={t('st.practica.datos')}>
          {ejercicio.data.map(dato => <li key={dato.sym}><Formula text={dato.sym} /> = {dato.value}{dato.unit ? ` ${dato.unit}` : ''}</li>)}
        </ul>
        <form className="st-formulario" ref={formulario} onSubmit={comprobar} noValidate>
          <label htmlFor="st-respuesta">{t('st.practica.respuesta')}</label>
          <div className="st-respuesta">
            <span className="st-respuesta-simbolo" aria-hidden="true"><Formula text={`${ejercicio.ask} =`} /></span>
            <input id="st-respuesta" className="pf-entrada" type="text" inputMode={ejercicio.answer < 0 ? 'text' : 'decimal'} autoComplete="off" spellCheck="false" enterKeyHint="done"
              aria-describedby={unidad ? 'st-unidad-respuesta' : undefined} value={item.texto} onChange={evento => cambiar({ texto: evento.target.value })} />
            {unidad && <span id="st-unidad-respuesta" className="st-respuesta-unidad">{unidad}</span>}
          </div>
          <div aria-live="polite">
            {revision?.estado === 'invalida' && <Notice tone="info">{t('st.practica.invalida')}</Notice>}
            {revision?.estado === 'bien' && <Notice tone="bien" title={t('st.practica.bien')}><Igualdad lado={ejercicio.ask} valor={resultado} /></Notice>}
            {revision?.estado === 'casi' && <Notice tone="casi" title={t('st.casi')}>{aviso}</Notice>}
            {revision?.estado === 'todavia' && <Notice tone="casi" icon="info" title={t('st.todaviaCon', { valor: revision.escrito })}>{aviso}</Notice>}
          </div>
          {revision?.estado === 'bien'
            ? <Button key="siguiente" iconEnd="seguir" onClick={evento => { evento.preventDefault(); ir(actual + 1); }}>{t(actual === ejercicios.length - 1 ? 'st.practica.terminar' : 'st.practica.siguiente')}</Button>
            : <Button key="comprobar" type="submit" icon="comprobar">{t('st.practica.comprobar')}</Button>}
        </form>
        <div className="st-ayudas">
          {!item.pista && !pistaEnAviso && revision?.estado !== 'bien' && <Button kind="quiet" icon="pista" onClick={() => cambiar({ pista: true })}>{t('st.practica.pista')}</Button>}
          <Button kind="quiet" aria-expanded={item.abierta} onClick={() => cambiar({ abierta: !item.abierta, solucion: true })}>{t(item.abierta ? 'st.ocultarComo' : 'st.verComo')}</Button>
          {revision?.estado !== 'bien' && <Button kind="quiet" onClick={() => { cambiar({ dejado: true }); ir(actual + 1); }}>{t('st.practica.dejar')}</Button>}
        </div>
        <div aria-live="polite">
          {item.pista && !pistaEnAviso && <Notice icon="pista" title={t('st.practica.pistaTitulo')}><Texto>{texto(ejercicio.hint)}</Texto></Notice>}
        </div>
        {item.abierta && <ol className="st-pasos">
          <li><span>{t('st.practica.pasoFormula')}</span><Formula text={ejercicio.steps[0]} /></li>
          <li><span>{t('st.practica.pasoDatos')}</span><Formula text={ejercicio.steps[1]} /></li>
          <li><span>{t('st.practica.pasoResultado')}</span><Igualdad lado={ejercicio.ask} valor={resultado} /></li>
        </ol>}
      </article>
      {masPractica}
    </div>
  </div>;
}
