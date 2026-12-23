// Una vista previa de lo que hace un estudiante con este contenido: simulador,
// caso y preguntas. No guarda nada ni cuenta como práctica.
import { useState } from 'react';
import { MathText } from '../../components/MathText.jsx';
import { CASES } from '../../curriculum/cases.js';
import { CHALLENGES } from '../../curriculum/challenges.js';
import { pickLang, topicById } from '../../curriculum/topics/recorrido.js';
import { useTranslation } from '../../i18n/LanguageProvider.jsx';
import { Button, Notice, Segmented } from '../../ui/kit.jsx';
import SimConReto from '../SimConReto.jsx';
import useSimDisponible from '../useSimDisponible.js';

function Opciones({ opciones, elegida, onElegir, texto }) {
  return <div className="te-opciones" role="group">
    {opciones.map((opcion, index) => <button key={index} type="button" aria-pressed={elegida === index} onClick={() => onElegir(index)}>
      {texto(opcion)}
    </button>)}
  </div>;
}

function Caso({ caso }) {
  const { t, language } = useTranslation();
  const texto = valor => pickLang(valor, language);
  const [paso, setPaso] = useState(0);
  const [elegida, setElegida] = useState(null);
  const actual = caso.steps[paso];
  const ultimo = paso === caso.steps.length - 1;
  const puedeSeguir = !actual.ask || elegida !== null;
  return <div className="te-vista-caja">
    <h3 className="pf-h3">{texto(caso.title)}</h3>
    <p className="te-dato">{t('te.proy.paso', { n: paso + 1, total: caso.steps.length })}</p>
    <p><MathText text={texto(actual.text)} /></p>
    {actual.ask && <>
      <p><b>{texto(actual.ask.q)}</b></p>
      <Opciones opciones={actual.ask.options} elegida={elegida} onElegir={setElegida} texto={texto} />
      {elegida !== null && <Notice tone={elegida === actual.ask.a ? 'bien' : 'casi'} live>
        <p>{texto(elegida === actual.ask.a ? actual.ask.yes : actual.ask.no)}</p>
      </Notice>}
    </>}
    {ultimo && puedeSeguir && caso.closing && <Notice><p>{texto(caso.closing)}</p></Notice>}
    <div className="te-acciones">
      {!ultimo && <Button kind="secondary" iconEnd="seguir" disabled={!puedeSeguir} onClick={() => { setPaso(paso + 1); setElegida(null); }}>{t('te.est.seguir')}</Button>}
      {paso > 0 && <Button kind="quiet" icon="repetir" onClick={() => { setPaso(0); setElegida(null); }}>{t('te.est.denuevo')}</Button>}
    </div>
  </div>;
}

function Preguntas({ quiz }) {
  const { language } = useTranslation();
  const texto = valor => pickLang(valor, language);
  const [elegidas, setElegidas] = useState({});
  return <div className="te-vista-caja">
    {quiz.map((item, n) => <div key={n} className="te-vista">
      <p><b><MathText text={texto(item.q)} /></b></p>
      <Opciones opciones={item.options} elegida={elegidas[n] ?? null} onElegir={index => setElegidas(previas => ({ ...previas, [n]: index }))} texto={texto} />
      {elegidas[n] != null && <Notice tone={elegidas[n] === item.a ? 'bien' : 'casi'} live><p>{texto(item.why)}</p></Notice>}
    </div>)}
  </div>;
}

export default function VistaEstudiante({ contentId }) {
  const { t, language } = useTranslation();
  const [vista, setVista] = useState('simulador');
  const topic = topicById(contentId);
  const caso = CASES[contentId];
  const reto = CHALLENGES[contentId];
  const disponible = useSimDisponible(topic.sim);
  return <div className="te-vista">
    <h3 className="pf-h3">{t('te.est.titulo')}</h3>
    <p className="te-dato">{t('te.est.nota')}</p>
    <Segmented label={t('te.est.titulo')} value={vista} onChange={setVista}
      options={['simulador', 'caso', 'preguntas'].map(id => ({ id, label: t(`te.est.${id}`) }))} />
    {vista === 'simulador' && <div className="te-vista-sim">
      {disponible === false ? <Notice><p>{t('te.est.sinSim')}</p></Notice> : <>
        {reto && <Notice title={t('te.est.reto')}><p>{pickLang(reto.text, language)}</p></Notice>}
        <SimConReto sim={topic.sim} reto={reto} />
      </>}
    </div>}
    {vista === 'caso' && (caso ? <Caso caso={caso} /> : <Notice><p>{t('te.est.sinCaso')}</p></Notice>)}
    {vista === 'preguntas' && <Preguntas quiz={topic.quiz ?? []} />}
  </div>;
}
