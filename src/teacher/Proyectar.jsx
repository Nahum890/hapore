// Proyector: pantalla completa sobre noche, con letras que se leen desde el fondo
// del aula. Pregunta → simulador → «Mostrar la respuesta» (idea y fórmula) → reto.
// Flechas para avanzar y volver, Esc para salir. Nunca muestra datos de
// estudiantes.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Formula } from '../components/MathText.jsx';
import { CASES } from '../curriculum/cases.js';
import { CHALLENGES } from '../curriculum/challenges.js';
import { contentDetail } from '../curriculum/content.js';
import { resolveContentId } from '../curriculum/route.js';
import { pickLang } from '../curriculum/topics/recorrido.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Icono, LanguageSwitch, ThemeSwitch, Lamina, Plate } from '../ui/kit.jsx';
import { leerPedido, pedir } from './pedido.js';
import { planDe } from './planes.js';
import SimConReto from './SimConReto.jsx';
import useSimDisponible from './useSimDisponible.js';
import './teacher.css';

const NOMBRE = { pregunta: 'te.proy.pregunta', simulador: 'te.proy.simulador', respuesta: 'te.proy.respuesta', reto: 'te.proy.reto' };
// En estos controles las flechas mueven el valor, no la presentación.
const USA_FLECHAS = 'input, select, textarea, [role="slider"], [role="radiogroup"], [role="tablist"], [contenteditable="true"]';

function usePantallaCompleta() {
  const [completa, setCompleta] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const cambio = () => setCompleta(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', cambio);
    return () => {
      document.removeEventListener('fullscreenchange', cambio);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);
  const alternar = () => (document.fullscreenElement
    ? document.exitFullscreen?.()
    : document.documentElement.requestFullscreen?.())?.catch(() => {});
  return { completa, alternar, disponible: Boolean(document.fullscreenEnabled) };
}

export default function Proyectar() {
  const { t, language } = useTranslation();
  const { route, go, back } = useApp();
  const contentId = resolveContentId(route.id) ?? 'mru';
  const content = contentDetail(contentId);
  const { topic, station } = content;
  const plan = planDe(contentId);
  const caso = CASES[contentId];
  const reto = CHALLENGES[contentId];
  const simDisponible = useSimDisponible(topic.sim);
  const pasos = ['pregunta', 'simulador', 'respuesta', ...(reto && simDisponible !== false ? ['reto'] : [])];
  const [actual, setActual] = useState(() => (leerPedido('paso') === 'reto' && reto ? 'reto' : 'pregunta'));
  const paso = pasos.includes(actual) ? actual : 'respuesta';
  const indice = pasos.indexOf(paso);
  const pantalla = usePantallaCompleta();
  const principal = useRef(null);
  const [pieResultado, setPieResultado] = useState(null);

  useEffect(() => { pedir('paso', null); }, []);
  useEffect(() => { principal.current?.focus({ preventScroll: true }); }, []);

  const salir = useCallback(() => {
    if (leerPedido('dentro')) back();
    else go('biblioteca', contentId, null, { replace: true });
  }, [back, go, contentId]);

  const irA = useCallback(destino => {
    setActual(destino);
    document.querySelector('.te-proy-cuerpo')?.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const tecla = event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') { if (!document.fullscreenElement) salir(); return; }
      if (event.target.closest?.(USA_FLECHAS)) return;
      if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); if (pasos[indice + 1]) irA(pasos[indice + 1]); }
      if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); if (pasos[indice - 1]) irA(pasos[indice - 1]); }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const pregunta = pickLang(content.question, language);
  const idea = caso?.closing ? pickLang(caso.closing, language) : pickLang(topic.summary, language)?.[0];
  // Una sola acción naranja: en el simulador la principal es la suya (poner en
  // marcha); en la respuesta, lo que sigue.
  const conReto = pasos.includes('reto');
  const conSim = paso === 'reto' || (paso === 'simulador' && simDisponible !== false);
  const avanzar = paso === 'pregunta' ? { texto: 'te.proy.aSimulador', ir: () => irA('simulador') }
    : paso === 'simulador' ? { texto: 'te.proy.mostrar', ir: () => irA('respuesta') }
      : paso === 'respuesta' && conReto ? { texto: 'te.proy.aReto', ir: () => irA('reto') }
        : { texto: 'te.proy.terminar', ir: salir };

  return <div className="te-proy pf-sobre-noche" data-tono={station.tone}>
    <header className="te-proy-barra">
      <Button kind="quiet" className="te-proy-salir" icon="cerrar" onClick={salir}><span>{t('te.proy.salir')}</span></Button>
      <ol className="te-proy-pasos" aria-label={t('te.proy.pasos')}>
        {pasos.map(item => <li key={item}>
          <button type="button" aria-current={item === paso ? 'step' : undefined} onClick={() => irA(item)}>{t(NOMBRE[item])}</button>
        </li>)}
      </ol>
      <div>
        <LanguageSwitch /><ThemeSwitch />
        {pantalla.disponible && <button type="button" className="pf-icono-boton" aria-pressed={pantalla.completa}
          aria-label={t(pantalla.completa ? 'te.proy.salirPantalla' : 'te.proy.pantalla')} title={t(pantalla.completa ? 'te.proy.salirPantalla' : 'te.proy.pantalla')} onClick={pantalla.alternar}>
          <Icono name={pantalla.completa ? 'cerrar' : 'pantalla'} />
        </button>}
      </div>
    </header>

    <main id="contenido" className="te-proy-cuerpo">
      <p className="pf-oculto" aria-live="polite">{t('te.proy.paso', { n: indice + 1, total: pasos.length })}: {t(NOMBRE[paso])}</p>

      {paso === 'pregunta' && <div className="te-proy-portada" key="pregunta">
        <div className="te-proy-pregunta-texto">
          <Plate station={station} />
          <h1 className="te-proy-pregunta">{pregunta}</h1>
          <p className="te-proy-idea">{pickLang(content.short, language)}</p>
        </div>
        <div className="te-proy-lamina"><Lamina id={contentId} ground eager /></div>
      </div>}

      {paso === 'simulador' && <div className="te-proy-sim" key="simulador">
        <h2>{pregunta}</h2>
        {simDisponible === false && caso
          ? <div className="te-proy-caso">
            <p className="te-proy-idea">{t('te.proy.sinSim')}</p>
            {caso.steps.map((item, i) => <p key={i}>{pickLang(item.ask ? item.ask.q : item.text, language)}</p>)}
          </div>
          : <SimConReto sim={topic.sim} panel="te-proy-panel" />}
      </div>}

      {paso === 'respuesta' && <div className="te-proy-respuesta" key="respuesta">
        <div className="te-proy-respuesta-texto">
          <Plate station={station} />
          <h2>{pickLang(plan.respuesta, language)}</h2>
          {idea && <p className="te-proy-idea">{idea}</p>}
        </div>
        <ul className="te-proy-formulas">{plan.formulas.map(f => <li key={f}><Formula text={f} /></li>)}</ul>
      </div>}

      {paso === 'reto' && <div className="te-proy-reto" key="reto">
        <h2>{pickLang(reto.text, language)}</h2>
        <SimConReto sim={topic.sim} reto={reto} panel="te-proy-panel" destino={pieResultado} />
      </div>}
    </main>

    <footer className="te-proy-pie">
      {indice > 0 ? <Button kind="quiet" icon="volver" onClick={() => irA(pasos[indice - 1])}>{t('ui.volver')}</Button> : <span />}
      <div className="te-proy-resultado" ref={setPieResultado} />
      {paso !== 'reto' && <span className="te-proy-teclas">{t('te.proy.teclas')}</span>}
      <div className="te-acciones">
        {paso === 'respuesta' && conReto && <Button kind="quiet" onClick={salir}>{t('te.proy.terminar')}</Button>}
        <button ref={principal} type="button" className={`pf-btn ${conSim ? 'pf-btn-secondary' : 'pf-btn-primary'}`} onClick={avanzar.ir}>
          {t(avanzar.texto)}
          {avanzar.texto !== 'te.proy.terminar' && <Icono name="seguir" size={22} />}
        </button>
      </div>
    </footer>
  </div>;
}
